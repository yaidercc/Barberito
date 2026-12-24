## Why

La base ya guarda los datos, pero la app todavía no puede agendar: las citas y el horario son de solo lectura. Esta fase agrega las operaciones que usarán el formulario, el calendario y la voz, con las reglas en un solo lugar para que las tres respondan lo mismo.

## What Changes

- **Horas libres:** dado un servicio y un día, saber a qué horas cabe completo.
- **Citas:** crear, mover y cambiar de estado, con la hora final y el precio tomados del servicio.
- **Rechazos claros:** cada motivo (ocupado, bloqueado, fuera de horario, en el pasado...) tiene su código y un mensaje en español.
- **Fuera de horario con permiso:** el barbero puede agendar o mover una cita fuera de su horario si lo confirma.
- **Buscar clientes** por nombre, sin importar tildes ni mayúsculas, o por teléfono.
- **Guardar el horario semanal** completo de una vez.

### Fuera de este cambio

- La agenda con huecos libres y ocupados que se ve en pantalla (fase 4): se arma en el front.
- Traducir los errores en el front (fase 3) y las pantallas (fases 3 a 8).
- Interpretar la voz (fase 5).
- Cambiar la duración de una sola cita: Yaider decidió que la duración sale siempre del servicio.

## Capabilities

### New Capabilities

- `disponibilidad`: a qué horas cabe un servicio en un día.

### Modified Capabilities

- `citas`: se agregan crear, mover y cambiar de estado.
- `clientes`: se agregan la búsqueda y el registro del cliente al agendar.
- `horario`: se agrega guardar el horario semanal completo.

## Impact

- **Archivos nuevos:** una migración en `supabase/migrations/` y cuatro tests en `supabase/tests/`.
- **Archivos que cambian:** `frontend/src/shared/types/database.ts` (generado).
- **Tablas y datos:** no cambian.
- **Dependencias:** ninguna nueva.
