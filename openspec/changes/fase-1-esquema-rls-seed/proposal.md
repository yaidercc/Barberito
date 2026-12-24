## Why

La base de datos está vacía. Antes de calcular horas libres o construir pantallas se necesita dónde guardar servicios, horario, clientes y citas, con la garantía de que cada barbero solo ve lo suyo y de que dos citas nunca se cruzan.

## What Changes

- **Seis tablas:** perfil del barbero, servicios, horario semanal, bloqueos de tiempo, clientes y citas, con sus validaciones.
- **Citas sin cruces:** la base de datos rechaza dos citas activas del mismo barbero a la misma hora.
- **Sin registro:** **BREAKING** frente a la fase 0, ya no se pueden crear cuentas desde la app. Hay una sola cuenta, la del barbero, creada de antemano.
- **Perfil automático:** al crear la cuenta queda creado el perfil del barbero, con su nombre y el de la barbería.
- **Teléfonos uniformes:** se guardan siempre como `+573001234567`, sin importar cómo se escriban.
- **Privacidad (RLS):** cada barbero solo accede a sus datos y quien no tiene sesión no accede a nada.
- **Datos demo:** una cuenta de prueba con servicios, horario, clientes y citas alrededor de la fecha actual.
- **Tests de la base de datos** y tipos de TypeScript regenerados.

### Fuera de este cambio

- Calcular horas libres, crear, mover o cambiar el estado de citas, buscar clientes y guardar el horario (fase 2). Hasta entonces, la app puede leer citas y horario, pero no escribirlos.
- Traducir los errores a mensajes para el usuario: los de citas en la fase 2 y los del front en la 3.
- Pantallas (fases 3 a 8). No habrá registro, y la pantalla de login se deja para la fase 9.
- Crear la cuenta real del barbero en producción (fase 9).
- Aplicar las migraciones en producción (fase 9).

## Capabilities

### New Capabilities

- `privacidad`: quién puede ver y cambiar los datos de cada barbero.
- `servicios`: servicios que ofrece el barbero, con duración, precio y color.
- `horario`: horario semanal por bloques y bloqueos de tiempo.
- `clientes`: datos de los clientes y formato de su teléfono.
- `citas`: datos de una cita, estados que ocupan horario y regla de no cruce.

### Modified Capabilities

- `cuentas`: se cierra el registro, se describe el inicio de sesión y cada cuenta trae su perfil.

## Impact

- **Archivos nuevos:** tres migraciones en `supabase/migrations/`, `supabase/seed.sql` y los tests en `supabase/tests/`.
- **Archivos que cambian:** `supabase/config.toml` (registro cerrado), `CLAUDE.md` (alcance), `frontend/src/shared/types/database.ts` (generado) y `README.md` (cuenta demo).
- **Base local:** `npm run db:reset` la borra y la recrea. Hoy está vacía, así que no se pierde nada.
- **Dependencias:** ninguna nueva. Se activan dos extensiones que ya trae Postgres: `btree_gist` y `unaccent`.
