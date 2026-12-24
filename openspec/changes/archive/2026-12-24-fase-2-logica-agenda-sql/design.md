## Context

Las tablas, los permisos y el constraint `appointments_no_overlap` existen desde la fase 1. El rol `authenticated` solo puede leer citas y horario. `rls.test.sql` falla si `anon` puede ejecutar cualquier función de `public`, así que cubre también las de esta fase.

## Goals / Non-Goals

**Goals:**
- Una sola implementación de "¿se puede agendar aquí?" para crear y mover.
- Funciones cortas y comentadas, que se puedan pasar una por una a servicios de NestJS o Spring.

**Non-Goals:**
- Funciones genéricas o configurables para reglas que el MVP no tiene.

## Decisions

### 1. Funciones

**Públicas** (las llama la app; `grant execute` solo a `authenticated`):

```sql
available_slots(p_service_id uuid, p_date date, p_exclude_appointment uuid default null)
  returns table (starts_at timestamptz, ends_at timestamptz)

create_appointment(
  p_service_id uuid, p_starts_at timestamptz,
  p_client_id uuid default null, p_client_name text default null, p_client_phone text default null,
  p_notes text default null, p_source appointment_source default 'PANEL',
  p_allow_outside_hours boolean default false
) returns appointments

reschedule_appointment(
  p_id uuid, p_starts_at timestamptz, p_service_id uuid default null,
  p_notes text default null, p_allow_outside_hours boolean default false
) returns appointments

set_appointment_status(p_id uuid, p_status appointment_status) returns appointments

search_clients(p_query text)
  returns table (id uuid, name text, phone text, appointments_count int, last_visit_at timestamptz)

replace_working_hours(p_blocks jsonb) returns setof working_hours
  -- [{ "weekday": 1, "start_time": "10:00", "end_time": "12:30" }, ...]
```

**Internas** (empiezan por `_`; nadie las puede llamar desde la app):

```sql
_raise_app_error(p_code text, p_detail text default null) returns void
_working_ranges(p_barber_id uuid, p_date date) returns setof tstzrange
_compute_slots(p_barber_id uuid, p_date date, p_duration int, p_not_before timestamptz,
  p_exclude_appointment uuid default null)
  returns table (starts_at timestamptz, ends_at timestamptz)
_slot_rejection(p_barber_id uuid, p_starts_at timestamptz, p_ends_at timestamptz,
  p_not_before timestamptz, p_allow_outside_hours boolean default false,
  p_exclude_appointment uuid default null) returns text  -- código, o null si se puede
```

Las internas reciben el barbero y la hora actual como parámetros. Así los tests usan fechas fijas y no dependen del reloj.

### 2. Seguridad

Las públicas usan `security definer`, porque el barbero no tiene permiso de escritura en citas ni horario, y `search_path` vacío. Como `security definer` se salta RLS, **cada consulta filtra por `auth.uid()`**. `search_clients` solo lee, así que usa `security invoker` y RLS la protege.

La migración quita el permiso de ejecución a `public` en todas y lo da a `authenticated` solo en las seis públicas.

### 3. Horas libres

`_working_ranges` convierte los bloques del día a `timestamptz` con la zona del barbero y une los que se tocan (`range_agg`). `_compute_slots` genera candidatos desde el inicio de cada rango con `generate_series`, cada `slot_interval_min`, mientras el servicio quepa completo. Luego descarta los cruces con citas activas y bloqueos, y los anteriores a `p_not_before`.

`available_slots` pasa `now()` como límite. Al mover una cita, el formulario manda su id en `p_exclude_appointment` para que no choque consigo misma. Un id de otro barbero no tiene efecto, porque solo se miran las citas propias.

### 4. Validar y luego guardar

`_slot_rejection` da el motivo exacto antes de escribir. Entre esa revisión y el guardado podría colarse otra cita, así que el constraint sigue siendo la garantía: las funciones capturan su error (`exclusion_violation`) y lo convierten en `SLOT_TAKEN`.

Al agendar, `p_not_before` es `now() - 5 minutos`. El inicio no tiene que coincidir con el intervalo de agenda: el barbero puede agendar a las 4:07.

`create_appointment` revisa en este orden: datos obligatorios y origen, servicio, cliente, horario. Una función corre en una sola transacción, así que un error deshace también el cliente recién creado.

### 5. Mover

La fila se bloquea con `for update`, para que dos cambios a la vez no se pisen.

| Qué cambia | Hora final y precio | Qué se revisa |
|---|---|---|
| Solo la hora | Conserva duración y precio de la cita | Todo |
| El servicio | Los del nuevo servicio | Todo; sin `IN_THE_PAST` si el inicio no cambia |
| Solo las notas | Iguales | Nada |

Notas: `null` las conserva y `''` las borra.

### 6. Estados

Una sola tabla de transiciones dentro de `set_appointment_status`. Al volver a `BOOKED` no se revisan bloqueos, horario ni hora pasada: es deshacer un toque equivocado. Solo importa que nadie haya ocupado el hueco, y eso lo garantiza el constraint.

### 7. Búsqueda

Se usa `strpos` sobre `unaccent(lower(...))` en vez de `like`, para que `%` y `_` no funcionen como comodines. Si el texto no tiene letras, se buscan sus dígitos en el teléfono.

### 8. Errores

Se lanzan con `errcode = 'P0001'`, el código en `message` y el texto en `detail`. `supabase-js` los entrega como `{ code: 'P0001', message: 'SLOT_TAKEN', details: '...' }`. Los textos viven solo en `_raise_app_error`:

| Código | Mensaje |
|---|---|
| `NOT_FOUND` | No encontramos ese registro |
| `SLOT_TAKEN` | Ese horario ya no está disponible |
| `TIME_OFF_CONFLICT` | Tienes ese horario bloqueado |
| `OUTSIDE_WORKING_HOURS` | Está fuera de tu horario de trabajo |
| `IN_THE_PAST` | Esa hora ya pasó |
| `SERVICE_INACTIVE` | Ese servicio no está disponible |
| `INVALID_STATUS_TRANSITION` | La cita no permite ese cambio |
| `CLIENT_REQUIRED` | Falta el cliente |
| `VALIDATION_ERROR` | Revisa los datos e intenta de nuevo |

`INVALID_PHONE` ya lo lanza `normalize_phone`. `replace_working_hours` usa `VALIDATION_ERROR` con un detalle propio, por ejemplo "Hay bloques que se cruzan". Los límites de las tablas (notas, nombre del cliente) también se convierten en `VALIDATION_ERROR`.

### 9. Tests

| Archivo | Cubre |
|---|---|
| `available_slots.test.sql` | `disponibilidad`, con `_compute_slots` y el lunes 2026-11-16 fijo |
| `create_appointment.test.sql` | Agendar, rechazos, permiso fuera de horario y cliente al agendar |
| `change_appointment.test.sql` | Mover y la tabla completa de estados |
| `clients_and_hours.test.sql` | `search_clients` y `replace_working_hours` |

Las funciones públicas se prueban con el rol `authenticated` y dos barberos. Las citas de prueba usan un lunes lejano (2030-01-07), menos las de hora pasada, que parten de `now()`. pgTAP no prueba dos sesiones a la vez, así que las solicitudes simultáneas se verifican aparte.

### 10. Diferencias con la documentación de partida

Para que Yaider las apruebe o las cambie:

1. **Mover también acepta "fuera de horario"** (`p_allow_outside_hours`). El contrato solo lo tenía al crear, así que una cita nocturna no se habría podido mover.
2. **Cambiar el servicio de una cita que ya empezó** no da `IN_THE_PAST`. El contrato decía "valida igual que crear", y eso lo impediría con el cliente en la silla.
3. **Mover solo la hora conserva precio y duración** originales. El contrato no lo aclaraba.
4. **Deshacer un "No asistió"** también falla con `SLOT_TAKEN` si el hueco se ocupó. El contrato solo lo decía para las canceladas.
5. **Los bloques seguidos se unen** al calcular horas libres.
6. **La búsqueda vacía** devuelve los clientes recientes, útil al abrir el buscador.
7. **`_slot_rejection`** recibe la hora final y el permiso fuera de horario. Sin ese permiso, no podría seguir revisando bloqueos y citas.
8. **`available_slots`** acepta la cita que se está moviendo. En el contrato solo lo hacía la función interna, así que el formulario de mover no habría ofrecido 4:15 para una cita de las 4:00.

## Risks / Trade-offs

- [`security definer` se salta RLS: olvidar un filtro expondría datos de otro barbero] → Cada función pública tiene un test con dos barberos.
- [Un teléfono repetido cambia el nombre del cliente guardado] → Es la regla del contrato. En la fase 4, el buscador ofrece primero los clientes existentes.
- [Sin teléfono se pueden acumular clientes repetidos] → Aceptado en el MVP. La búsqueda y la voz proponen los existentes antes de crear.

## Migration Plan

Una migración nueva que solo agrega funciones. En local se aplica con `npm run db:reset`, que recarga los datos demo.
