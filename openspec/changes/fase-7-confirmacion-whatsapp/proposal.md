## Why

Al agendar, el cliente se queda sin nada por escrito y puede olvidar la hora. El barbero necesita mandarle por WhatsApp un texto claro con el día, la hora y el servicio.

## What Changes

- **"Copiar confirmación"** copia el texto de la cita y avisa "Copiado". El barbero lo pega él mismo en el chat del cliente.
- **Está en tres lugares:** al terminar de agendar con el formulario, en el aviso después de agendar por voz y en el detalle de una cita agendada.
- **Ajustes:** al editar la nota se ve cómo quedará el texto. Se quita el campo Dirección, porque la confirmación no la lleva.

### Fuera de este cambio

- Imagen de la confirmación y dirección de la barbería: Yaider decidió dejar solo el texto. La columna `address` sigue en la base de datos, sin uso.
- Abrir WhatsApp desde la app, envío automático, recordatorios y API de WhatsApp.
- Texto editable, más allá de la nota.
- Avisos de cita movida o cancelada. Una cita movida se puede volver a copiar desde su detalle, con la hora nueva.
- Registrar si la confirmación se copió o se envió.

## Capabilities

### New Capabilities

- `confirmacion`: qué dice el texto de la confirmación y cómo se copia.

### Modified Capabilities

- `citas`: "Cita agendada" y el detalle de una cita agendada ofrecen copiar la confirmación.
- `voz`: el aviso después de agendar también ofrece copiar la confirmación.
- `cuentas`: Ajustes solo pide la nota de la confirmación, con una vista previa del texto. Ya no pide la dirección.

## Impact

- **Código:** nueva feature `frontend/src/features/confirmation/`; cambios en `agenda`, `voice`, `settings`, `barber` y en los avisos de `shared/ui`.
- **Documentación:** `CLAUDE.md` y `README.md` hablan de una imagen y se corrigen.
- **Base de datos:** sin cambios.
- **Dependencias:** ninguna nueva.
