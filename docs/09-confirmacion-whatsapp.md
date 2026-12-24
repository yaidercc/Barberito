# 09 — Confirmación de la cita para compartir por WhatsApp (P1)

> Después de agendar, el barbero le manda al cliente una **imagen** bonita con los datos de la cita (y un texto), para que tenga clara la hora y llegue a tiempo.
> **Todo pasa en el front.** No hace falta backend nuevo, ni API de WhatsApp, ni guardar imágenes: la imagen se dibuja en el celular y se comparte con el menú nativo.

Mockup: `design/screens/06-confirmacion.png` (fuente: `06-confirmacion.html`).

## Cuándo aparece

1. **Justo después de agendar**: en el éxito de `NewAppointmentSheet` y en el toast de éxito de la voz, con el botón **Enviar confirmación**.
2. **Desde una cita**: en `AppointmentSheet` (citas `BOOKED`), con el botón **Enviar confirmación**. Sirve para mandarla después de terminar el corte.

## `ShareConfirmationSheet`

```
┌───────────────────────────────┐
│  Confirmación para Carlos     │
│  ┌─────────────────────────┐  │
│  │   [vista previa imagen] │  │  ← la misma imagen que se va a mandar
│  └─────────────────────────┘  │
│  [ Compartir imagen        ]  │  ← principal (rojo)
│  [ Enviar texto a Carlos   ]  │  ← solo si el cliente tiene teléfono
│  [ Descargar imagen        ]  │
└───────────────────────────────┘
```

| Botón | Qué hace |
|---|---|
| **Compartir imagen** | Copia el texto al portapapeles y abre el menú de compartir del celular con el PNG (`navigator.share({ files: [png], text })`). El barbero escoge WhatsApp y el chat. Toast: "Texto copiado: pégalo si WhatsApp no lo incluye" |
| **Enviar texto a {cliente}** | Abre `https://wa.me/573001234567?text=<texto>`, que va **directo al chat del cliente** con el mensaje escrito. Solo si tiene teléfono |
| **Descargar imagen** | Descarga `cita-carlos-2026-12-26.png` (sirve en el computador o para mandarla después) |

Si el navegador no soporta compartir archivos (`!navigator.canShare?.({ files })`, típico en el computador), **Compartir imagen** se oculta y queda **Descargar imagen** como principal.

## La imagen (`render-confirmation-image.ts`)

`renderConfirmationImage(data: ConfirmationData): Promise<Blob>` → PNG de **1080 × 1350** (formato vertical 4:5, se ve bien en el chat de WhatsApp).

- Se dibuja con la **Canvas API** directamente (sin html2canvas ni otras librerías).
- **Antes de dibujar**: `await document.fonts.load('96px "Bebas Neue"')`, `await document.fonts.load('48px Rye')` y `await document.fonts.load('600 40px Inter')`. Si no, el canvas usa la fuente por defecto.
- `canvas.toBlob(cb, 'image/png')`.
- La vista previa del sheet usa **la misma función** (un `<img src={URL.createObjectURL(blob)}>`, revocando la URL al cerrar). Así lo que se ve es exactamente lo que se manda.

Diseño (de arriba hacia abajo, ver el mockup):

| Elemento | Estilo |
|---|---|
| Fondo | `#1A1918` |
| Franja de poste arriba y abajo | 20 px, las rayas rojo/crema/azul de la marca |
| Nombre de la barbería | Rye, 56 px, crema, centrado |
| "¡TU CITA QUEDÓ AGENDADA!" | Bebas Neue, 72 px, rojo `#D93A2B` |
| "Hola, Carlos" | Inter 600, 44 px, crema |
| Tarjeta central (`#24221F`, radio 32) | Día ("VIERNES 26 DE DICIEMBRE", Bebas 80 px, crema) y hora grande ("4:00 P. M.", Bebas 180 px, dorado `#D4A83A`) |
| Servicio y precio | "Corte + barba · $35.000", Inter 40 px, `#B5AB9C` |
| Dirección (si hay) | Ícono de pin dibujado con path + texto, Inter 36 px |
| Nota | Recuadro con borde dorado: "Llega 5 minutos antes…", Inter 36 px, con salto de línea automático (máximo 3 líneas, con `…` si se pasa) |
| Pie | "Agendado con Barber App", 24 px, `#8F877B` |

- Textos largos (nombre de la barbería o del servicio): reducir la fuente hasta que quepan en 920 px de ancho (`ctx.measureText`). Escribir un helper `fitText()`.
- Sin datos de otros clientes ni del barbero que no se quieran mostrar (no va el teléfono del cliente en la imagen).

## El texto (`confirmation-text.ts`)

`buildConfirmationText(data): string`. Plantilla fija del MVP (la nota y la dirección salen de Ajustes):

```
¡Hola Carlos! 💈
Tu cita en *Barbería Cabrera* quedó agendada:

📅 *Viernes 26 de diciembre*
🕓 *4:00 p. m.*
✂️ Corte + barba · $35.000
📍 Calle 10 # 43-20, Medellín

Llega 5 minutos antes. Si no puedes venir, avísame con tiempo.
```

- Los `*` son negrita en WhatsApp.
- Saludo con el **primer nombre** del cliente (`"Carlos Gómez"` → `"Carlos"`).
- Fecha y hora en la zona del barbero, con `date-fns` (locale `es`), la primera letra en mayúscula.
- Si no hay dirección, se omite esa línea.
- `whatsappUrl(text, phone)`: `https://wa.me/<dígitos sin +>?text=<encodeURIComponent(text)>`, o `https://wa.me/?text=...` sin teléfono.

### Tests (Vitest)
| Caso | Esperado |
|---|---|
| Datos completos | El texto coincide con la plantilla de arriba |
| Sin dirección | No aparece la línea 📍 |
| Cita a las 7:30 p. m. de Bogotá (00:30Z del día siguiente) | Muestra el día local correcto y "7:30 p. m." |
| Nombre "carlos andrés gómez" | Saludo "¡Hola Carlos!" |
| `whatsappUrl` con `+573001234567` | `https://wa.me/573001234567?text=...` con el texto codificado |
| `whatsappUrl` sin teléfono | `https://wa.me/?text=...` |

## Ajustes relacionados

En Ajustes → **Confirmación para clientes**:
- **Dirección** (`barbers.address`, opcional).
- **Nota final** (`barbers.confirmation_note`, por defecto "Llega 5 minutos antes. Si no puedes venir, avísame con tiempo.").
- Vista previa en vivo con datos de ejemplo (`ConfirmationPreview`).

## Fuera del MVP
- Página web con link de la cita (por ejemplo `/cita/<id>`) con botón "Agregar a mi calendario".
- Envío automático por la API de WhatsApp o recordatorio el día anterior.
- Plantillas de texto editables por el barbero.
