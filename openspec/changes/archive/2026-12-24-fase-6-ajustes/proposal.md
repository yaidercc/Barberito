## Why

Hoy los servicios y el horario solo existen porque vienen en los datos demo. Sin esta pantalla, el barbero no puede usar la app con sus precios y sus horas, ni cambiarlos cuando suba un precio o deje de trabajar un día.

## What Changes

- **Servicios:** agregar, editar, desactivar y volver a activar, con nombre, duración, precio y color.
- **Horario:** por cada día, abierto o cerrado, hora de abrir, de cerrar y almuerzo. El mismo horario se puede aplicar a varios días de una vez.
- **Agenda:** cada cuánto se ofrecen horas para agendar (15, 30 o 60 minutos).
- **Confirmación para clientes:** dirección de la barbería y nota final.
- **Perfil:** nombre del barbero y de la barbería.
- Todo cambio se refleja de inmediato en la agenda, el formulario y la voz.

### Fuera de este cambio

- La vista previa de la confirmación (fase 7). Aquí solo se guardan la dirección y la nota.
- El bloque "Bot de WhatsApp" y "Copiar mi link de reservas" del mockup: no van en el MVP.
- Borrar servicios: se desactivan, porque hay citas que los usan.
- Cambiar el correo, la contraseña o la zona horaria.
- Horarios que pasan de la medianoche.
- Avisar qué citas quedan por fuera al cambiar el horario. Siguen visibles en la agenda.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `servicios`: se agrega administrar los servicios desde Ajustes.
- `horario`: se agrega editar el horario semanal desde Ajustes.
- `cuentas`: se agrega editar desde Ajustes el perfil, los datos de la confirmación y el intervalo de agenda.

## Impact

- **Código:** `frontend/src/features/` (`settings`, `services`, `barber`) y piezas compartidas en `frontend/src/shared/`.
- **Base de datos:** sin migraciones. Los permisos y `replace_working_hours` ya existen; solo se agrega un test.
- **Dependencias:** ninguna nueva.
