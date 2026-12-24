## Why

La base de datos está vacía. Antes de calcular horas libres o construir pantallas se necesita dónde guardar servicios, horario, clientes y citas, con la garantía de que cada barbero solo ve lo suyo y de que dos citas nunca se cruzan.

## What Changes

- **Seis tablas:** perfil del barbero, servicios, horario semanal, bloqueos de tiempo, clientes y citas, con sus validaciones.
- **Citas sin cruces:** la base de datos rechaza dos citas activas del mismo barbero a la misma hora.
- **Perfil automático:** al registrarse, el barbero queda con su perfil creado. **BREAKING** para el registro de la fase 0: ahora el nombre y el nombre de la barbería son obligatorios.
- **Teléfonos uniformes:** se guardan siempre como `+573001234567`, sin importar cómo se escriban.
- **Privacidad (RLS):** cada barbero solo accede a sus datos y quien no tiene sesión no accede a nada.
- **Datos demo:** una cuenta de prueba con servicios, horario, clientes y citas alrededor de la fecha actual.
- **Tests de la base de datos** y tipos de TypeScript regenerados.

### Fuera de este cambio

- Calcular horas libres, crear, mover o cambiar el estado de citas, buscar clientes y guardar el horario (fase 2). Hasta entonces, la app puede leer citas y horario, pero no escribirlos.
- Traducir los errores a mensajes para el usuario: los de citas en la fase 2 y los del front en la 3.
- Pantallas (fases 3 a 8).
- Aplicar las migraciones en producción (fase 9).

## Capabilities

### New Capabilities

- `privacidad`: quién puede ver y cambiar los datos de cada barbero.
- `servicios`: servicios que ofrece el barbero, con duración, precio y color.
- `horario`: horario semanal por bloques y bloqueos de tiempo.
- `clientes`: datos de los clientes y formato de su teléfono.
- `citas`: datos de una cita, estados que ocupan horario y regla de no cruce.

### Modified Capabilities

- `cuentas`: el registro pide nombre y nombre de la barbería, y crea el perfil del barbero.

## Impact

- **Archivos nuevos:** tres migraciones en `supabase/migrations/`, `supabase/seed.sql` y los tests en `supabase/tests/`.
- **Archivos que cambian:** `frontend/src/shared/types/database.ts` (generado) y `README.md` (cuenta demo).
- **Base local:** `npm run db:reset` la borra y la recrea. Hoy está vacía, así que no se pierde nada.
- **Dependencias:** ninguna nueva. Se activan dos extensiones que ya trae Postgres: `btree_gist` y `unaccent`.
