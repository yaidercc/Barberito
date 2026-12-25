## Context

El perfil ya trae `shop_name`, `confirmation_note` y `timezone`. Todo se hace en el front.

| Situación | Consecuencia |
|---|---|
| `create_appointment` ya devuelve la cita con su precio, pero el front solo usa el id | Se devuelve también el precio; no hace falta otra consulta |
| El panel (`<dialog>`) tapa los avisos (toast) | Dentro de un panel, "Copiado" se muestra en el mismo panel |
| Los avisos solo aceptan un botón, y el micrófono les quita ancho | Con dos acciones, van en una fila debajo del mensaje |
| Un aviso dura 8 segundos y es angosto | Si falla copiar desde ahí, el texto se muestra en un panel |
| Tocar una acción cierra el aviso | Al copiar desde el aviso de la voz sale otro, "Copiado", que conserva "Deshacer" |

## Goals / Non-Goals

**Goals:**
- Copiar con un toque, sin salir de la app.
- Que el texto sea una función pura con tests, la misma para copiar y para la vista previa.

**Non-Goals:**
- Abrir WhatsApp o usar el teléfono del cliente.
- Un motor de plantillas.

## Decisions

### 1. Archivos

```
frontend/src/features/
  confirmation/
    components/  CopyConfirmationButton, ManualCopy, ConfirmationPreview
    lib/         confirmation-text.ts
```

`confirmation` no conoce las citas, solo `ConfirmationData`. Así la usan `agenda`, `voice` y `settings` sin dependencias en círculo.

### 2. Texto

```ts
interface ConfirmationData {
  shopName: string;
  note: string;          // vacía: se omite
  clientName: string;
  serviceName: string;
  price: number;         // el de la cita, no el del servicio
  startsAt: Date;
  timezone: string;
}

buildConfirmationText(data): string
```

- `ConfirmationData` no tiene teléfono ni notas de la cita: así no pueden terminar en el texto.
- En `shared/lib/dates.ts` se agrega el formato "Sábado 26 de diciembre", sin coma.

### 3. Copiar

- `navigator.clipboard.writeText`, llamado directamente al tocar.
- `CopyConfirmationButton` muestra "Copiado" debajo del botón, en una región `role="status"` para que se anuncie.
- **Si falla** (sin permiso, o sin HTTPS, donde `navigator.clipboard` ni existe), sale `ManualCopy`: "No se pudo copiar. Cópialo a mano:" y el texto en un `<textarea readOnly>`, con su etiqueta y alto suficiente para verlo completo. Al enfocarlo se selecciona todo, para que en el celular baste con tocar "Copiar" en el menú del sistema. Muestra el texto tal cual, con los asteriscos, porque es lo que se pega.
- **Desde el aviso de la voz**, `ManualCopy` va en un `Sheet` que abre `VoiceButton`, que sigue montado después de agendar. Ahí ya no está "Deshacer"; la cita se puede cancelar desde su detalle.
- `createAppointment` y `useSaveAppointment.create` devuelven `{ id, price }`. El cliente, el servicio y la hora ya están en el formulario o en la tarjeta de voz.

### 4. Dónde aparece

| Lugar | Cambio |
|---|---|
| "Cita agendada" | "Copiar confirmación" como acción principal y "Listo" como secundaria |
| Detalle de una cita `BOOKED` | "Copiar confirmación" debajo de "Hecho". El panel sigue abierto |
| Aviso de la voz | `ToastOptions.action` pasa a `actions`, una lista. Los avisos con una acción o ninguna se ven y funcionan igual que hoy |
| Ajustes | Se quita Dirección. `ConfirmationPreview` muestra el texto debajo de la nota, con las negritas como en WhatsApp |

`address` sale también de `Barber` y de sus consultas en el front, porque nadie más la usa. La columna, su límite, sus permisos y sus tests en la base no se tocan.

### 5. Tests

- **Función pura:** el texto, con todos los casos del spec.
- **Componentes:** simulando el portapapeles, copiar y fallar en cada lugar, un aviso con dos acciones y la vista previa. Al fallar se comprueba que el texto en pantalla es idéntico al que se habría copiado.
- **Avisos que ya existen:** "Deshacer" al cambiar el estado de una cita, quitar un bloqueo, desactivar un servicio y agendar por voz. Los cuatro ya tienen test, y deben pasar sin cambiar lo que comprueban.
- **En un celular real:** pegar el texto en un chat de WhatsApp. Lo tiene que probar Yaider.

### 6. Diferencias con la documentación de partida

1. **Solo texto, sin imagen ni dirección.** Decisión de Yaider.
2. **La app no abre WhatsApp: solo copia.** Decisión de Yaider.
3. **Sin nota, el texto termina en el servicio.** El plan no lo decía.
4. **El mockup `06-confirmacion` queda sin uso.** El archivo se conserva, pero se quita del `README.md`.

## Risks / Trade-offs

- [El barbero puede pegar el texto en el chat equivocado] → El saludo lleva el nombre del cliente.
- [Copiar solo funciona con HTTPS o en `localhost`] → En producción hay HTTPS. Sin HTTPS se muestra el texto para copiarlo a mano. Para probar antes en el celular se usa Chrome con reenvío de puertos por USB.
- [El primer nombre puede no ser el ideal, como "Don Carlos" → "Don"] → Se puede corregir en el chat antes de enviar.
