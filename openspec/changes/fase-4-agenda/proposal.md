## Why

Es una de las dos prioridades del barbero: ver de un vistazo qué horas tiene libres y cuáles ocupadas, con qué cliente y qué servicio, y poder agendar tocando un hueco. La base de datos ya lo permite; falta la pantalla.

## What Changes

- **Hoy:** el siguiente cliente, lo ganado en el día y la línea de tiempo con citas, huecos libres y bloqueos.
- **Calendario:** vistas de día, semana y mes, con flechas y botón "Hoy".
- **Agendar** desde un hueco o con un botón: cliente, servicio, fecha, hora y notas.
- **Cada cita** se puede marcar como hecha o no asistió, cancelar y mover. Lo que se toca por error se deshace desde el aviso.
- **Bloquear tiempo** y quitar bloqueos, con aviso de las citas que quedan dentro.
- **Mover citas de un servicio que cambió:** las horas ofrecidas usan la duración de la cita, y funcionan aunque el servicio esté desactivado. Hoy no es así.

### Fuera de este cambio

- Agendar por voz (fase 5) y enviar la confirmación por WhatsApp (fase 7).
- Crear o editar servicios y horario (fase 6). Por ahora se usan los de la cuenta demo.
- Ganancias por periodo (fase 8). Aquí solo sale lo ganado hoy.
- Ver el historial de citas canceladas o de quienes no asistieron.
- Editar un bloqueo: se quita y se crea otro.

## Capabilities

### New Capabilities

- `agenda`: cómo ve el barbero sus días: citas, huecos libres y bloqueos, en Hoy y en el Calendario.

### Modified Capabilities

- `citas`: se agregan el formulario para agendar y mover, y las acciones con "Deshacer".
- `clientes`: se agrega elegir o crear el cliente en el formulario.
- `horario`: se agrega bloquear tiempo desde la app.
- `disponibilidad`: cambia qué horas se ofrecen al mover una cita.
- `identidad-visual`: se agregan los formatos de hora, duración y plata, y una excepción de tamaño para la vista de semana.

## Impact

- **Código:** `frontend/src/features/` (`agenda`, `today`, `calendar`, `services`, `clients`) y piezas compartidas en `frontend/src/shared/`.
- **Base de datos:** una migración que reemplaza `available_slots`. Las tablas y los datos no cambian.
- **Dependencias:** ninguna nueva.
