## Context

La base local es Postgres 17 y no tiene tablas propias. Dos comportamientos de Supabase, comprobados en esta base, condicionan el diseño:

- **Permisos amplios por defecto:** cada tabla nueva en `public` les da a `anon` y `authenticated` todos los permisos. Sin RLS, `anon` lee la tabla. Con RLS activado y sin políticas, todavía puede vaciarla con `TRUNCATE`, porque RLS no cubre ese comando. La API no lo expone, pero el permiso sobra.
- **Las llaves foráneas no conocen al barbero:** una llave simple `client_id → clients(id)` acepta una cita del barbero A con un cliente del barbero B.

## Goals / Non-Goals

**Goals:**
- Que las reglas de los datos vivan en la base y se cumplan sin importar quién escriba: la app, un script o el futuro backend.
- SQL estándar y comentado. Lo propio de Supabase (`auth.uid()`, `auth.users`, roles) queda en las migraciones 2 y 3, para que al migrar se sepa qué reemplazar.

**Non-Goals:**
- Optimizar para muchos datos. Un barbero tiene unas decenas de citas por semana.

## Decisions

### 1. Tablas

Todas usan `id uuid default gen_random_uuid()`, salvo `barbers`, y `barber_id uuid not null references barbers(id) on delete cascade`. Fecha y hora en `timestamptz`; plata en `integer` (COP).

```
auth.users 1──1 barbers 1──* services, working_hours, time_off, clients, appointments
                             appointments *──1 clients
                             appointments *──1 services
```

**Enums:** `appointment_status` (`BOOKED`, `DONE`, `NO_SHOW`, `CANCELLED`), `appointment_source` (`PANEL`, `VOICE`, `LINK`, `WHATSAPP`; los dos últimos reservados) y `service_color` (`red`, `blue`, `gold`, `green`, `purple`).

| Tabla | Columnas propias | Restricciones |
|---|---|---|
| `barbers` | `id` (= `auth.users.id`, cascade), `name`, `shop_name`, `timezone` = `'America/Bogota'`, `slot_interval_min smallint` = 15, `address` null, `confirmation_note` = `'Llega 5 minutos antes. Si no puedes venir, avísame con tiempo.'`, `created_at` | nombres de 2 a 100; intervalo 15, 30 o 60; dirección y nota hasta 200 |
| `services` | `name`, `duration_min smallint` = 30, `price`, `color` = `'red'`, `is_active` = true, `created_at` | nombre de 2 a 80; duración de 5 a 480 y múltiplo de 5; precio ≥ 0; único `(barber_id, id)` |
| `working_hours` | `weekday smallint` (ISO, 1 = lunes), `start_time time`, `end_time time` | día de 1 a 7; inicio < fin; `working_hours_no_overlap` |
| `time_off` | `starts_at`, `ends_at`, `reason` null, `created_at` | inicio < fin; motivo hasta 200 |
| `clients` | `name`, `phone` null, `created_at` | nombre de 1 a 100; único `(barber_id, phone)` si hay teléfono; único `(barber_id, id)` |
| `appointments` | `client_id`, `service_id`, `starts_at`, `ends_at`, `price`, `status` = `'BOOKED'`, `source` = `'PANEL'`, `notes` null, `created_at` | inicio < fin; precio ≥ 0; notas hasta 300; `appointments_no_overlap` |

`duration_min` es un promedio que el barbero ajusta por servicio, no un valor fijo. El fin de cada cita (`ends_at`) se guarda en la propia cita, y la base no lo obliga a coincidir con la duración del servicio.

Los largos de los nombres se miden con `trim`, para que un nombre de solo espacios no pase.

**Índices:** `services(barber_id)`, cubierto por el único; `working_hours(barber_id, weekday)`; `time_off(barber_id, starts_at)`; `clients(barber_id, lower(name))`; `appointments(barber_id, starts_at)`; `appointments(barber_id, client_id)` para el historial de cada cliente.

### 2. Cruces con constraints de exclusión

Un constraint de exclusión es una regla de Postgres que rechaza dos filas que se solapan. Funciona aunque lleguen dos escrituras a la vez, cosa que una validación en código no garantiza.

```sql
exclude using gist (barber_id with =, tstzrange(starts_at, ends_at, '[)') with &&)
  where (status in ('BOOKED','DONE'))
```

El rango `[)` incluye el inicio y no el fin, así que dos citas seguidas no se cruzan. En `working_hours` se usa la misma idea con una fecha fija más la hora. Necesita la extensión `btree_gist`. Al violarse, Postgres devuelve `23P01`, que la fase 2 traducirá a `SLOT_TAKEN`.

### 3. Llaves compuestas en las citas

`appointments` referencia `(barber_id, client_id) → clients(barber_id, id)`, y lo mismo con servicios. Así la base impide mezclar barberos, sin depender de que cada función lo valide.

Al borrar se usa `no action` en vez de `restrict`: igual impide borrar un cliente con citas, pero espera al final de la operación. Eso permite borrar la cuenta completa sin depender del orden en que se borran las tablas.

### 4. Una sola cuenta, sin registro

Yaider decidió que por ahora no hay registro. En `config.toml`, `[auth] enable_signup = false` lo cierra en el servidor: no basta con quitar la pantalla, porque la API seguiría aceptando registros. El inicio de sesión sigue igual.

Se conserva el trigger `on_auth_user_created`, que corre después de insertar en `auth.users` y crea la fila en `barbers` con `name` y `shop_name`. Así ninguna cuenta queda sin perfil. Usa `security definer` (corre con permisos de su dueño) y `search_path` vacío. Si faltan datos, la cuenta no se crea.

- **En local**, la cuenta la crea el seed.
- **En producción** se crea una vez, en la fase 9, con la API de administración o SQL. El formulario de Studio no sirve porque no pide el nombre ni la barbería. Allá también hay que cerrar el registro.

**Tampoco hay pantalla de login por ahora.** En desarrollo, la app entrará sola con la cuenta demo (se hace en la fase 3), y las reglas de privacidad siguen activas desde el principio. Esa entrada automática no puede ir a producción: la contraseña quedaría a la vista en el navegador y cualquiera con el enlace vería los datos de los clientes. Por eso el login se hace en la fase 9, antes de publicar.

Las tablas siguen separadas por barbero. Eso no agrega trabajo y permite abrir el registro después sin migrar datos.

### 5. Teléfono normalizado por la base

`normalize_phone(text) returns text` aplica las reglas del spec `clientes` y lanza `INVALID_PHONE` si no puede. Un trigger en `clients` la usa al insertar o cambiar el teléfono.

Alternativa: normalizar solo en el front. Se descarta porque bastaría un camino que lo olvide para tener clientes duplicados.

### 6. Permisos

Dos capas: los `grant` dicen qué operaciones existen y RLS dice sobre qué filas.

1. Quitar a `anon` y `authenticated` los permisos por defecto en tablas, secuencias y funciones de `public`, incluidas las futuras que cree el rol `postgres`.
2. Quitar a `public` la ejecución de cada función nueva. Postgres la da por defecto, así que cada migración que cree funciones debe hacerlo.
3. Dar a `authenticated` solo esto:

| Tabla | select | insert | update | delete |
|---|---|---|---|---|
| `barbers` | sí | no (lo hace el trigger) | `name`, `shop_name`, `address`, `confirmation_note`, `slot_interval_min` | no |
| `services` | sí | sí | `name`, `duration_min`, `price`, `color`, `is_active` | no |
| `working_hours` | sí | no | no | no |
| `time_off` | sí | sí | `starts_at`, `ends_at`, `reason` | sí |
| `clients` | sí | sí | `name`, `phone` | no |
| `appointments` | sí | no | no | no |

4. RLS activado en las seis tablas, con una política por operación permitida: `barber_id = (select auth.uid())`, o `id` en `barbers`. El `select` hace que Postgres calcule el usuario una sola vez por consulta.

### 7. Migraciones

| Archivo | Contenido |
|---|---|
| `<fecha>_init.sql` | Extensiones (en el esquema `extensions`), enums, tablas, restricciones e índices |
| `<fecha>_auth_trigger.sql` | `normalize_phone`, trigger de teléfono y trigger de registro |
| `<fecha>_rls.sql` | Permisos, RLS y políticas |

`unaccent` se activa ya, aunque se usa en la búsqueda de la fase 2.

### 8. Datos demo (`seed.sql`)

Solo se carga con `npm run db:reset` en la base local.

- **Cuenta:** `demo@barber.app` / `demo12345`, "Barbería Cabrera", `Calle 10 # 43-20, Medellín`. Se inserta en `auth.users` y `auth.identities`.
- **Servicios:** Corte (30 min, $25.000, rojo), Barba (20 min, $15.000, azul) y Corte + barba (45 min, $35.000, dorado).
- **Horario:** lunes a sábado, 10:00–12:30 y 13:30–19:00.
- **Clientes:** 8, entre ellos Carlos Gómez, Carlos Ruiz y Andrés Mejía, y al menos uno sin teléfono.
- **Citas:** `DONE` en días pasados, `BOOKED` hoy y en los próximos días, un `NO_SHOW` y una `CANCELLED`. Hoy quedan huecos libres.
- **Bloqueo:** uno en los próximos días.

"Hoy" es la fecha en Bogotá, no `current_date`: la base está en UTC y desde las 7 p. m. ya estaría en el día siguiente. Los días pasados y futuros saltan los domingos. Las citas de hoy se crean siempre; si hoy es domingo, quedan fuera de horario.

### 9. Tests

pgTAP, en `supabase/tests/`. Cada archivo corre en una transacción que se deshace.

| Archivo | Cubre |
|---|---|
| `schema.test.sql` | Validaciones, cruces, llaves compuestas y borrado (`servicios`, `horario`, `citas`, `cuentas`) |
| `phone.test.sql` | Formato y unicidad del teléfono (`clientes`) |
| `rls.test.sql` | Aislamiento, `anon`, escritura limitada y trigger de registro (`privacidad`, `cuentas`) |

`rls.test.sql` también recorre el catálogo de Postgres y falla si alguna tabla de `public` no tiene RLS o si `anon` puede ejecutar una función propia. Así protege las fases siguientes.

### 10. Diferencias con la documentación de partida

Para que Yaider las apruebe o las cambie:

1. **Llaves compuestas** en las citas, en vez de simples con `restrict` (decisión 3).
2. **El teléfono lo normaliza la base** con un trigger; el documento solo creaba la función (decisión 5).
3. **Permisos por columna**, además de RLS (decisión 6). El documento solo impedía cambiar el `id` del perfil.
4. **La zona horaria no se puede editar** desde la app. El contrato tampoco la incluye entre los campos editables.
5. **"Hoy" en hora de Bogotá**, en vez de `current_date` (decisión 8).
6. **El seed suma una cita cancelada y un bloqueo**, porque la fase 4 los necesita para probar el calendario.
7. **Duración de 30 minutos por defecto** en los servicios, pedida por Yaider. El documento la dejaba obligatoria y sin valor inicial.
8. **Sin registro, y login para la fase 9**, por decisión de Yaider (decisión 4). El documento incluía ambas pantallas en la fase 3.

## Risks / Trade-offs

- [El seed escribe en tablas internas de Auth, que pueden cambiar con la CLI] → La verificación incluye iniciar sesión de verdad con la cuenta demo.
- [La contraseña demo es pública] → El seed no se sube a producción: `supabase db push` no lo incluye si no se pide.
- [Un error en el trigger impide crear la cuenta] → Tiene tests, y se prueba también creando una cuenta por la API de administración.
- [Olvidar los permisos en una función futura] → El test que recorre el catálogo lo detecta.

## Migration Plan

Solo afecta la base local: `npm run db:reset` aplica todo desde cero. Mientras no haya producción, un error se corrige editando la migración y repitiendo el reset. Después de la fase 9, solo con migraciones nuevas.
