# 01 — Producto

## El problema

Un barbero de barrio recibe las reservas por WhatsApp y las anota a mano en la app de notas del celular (nombre y hora). Cada vez que alguien le escribe, **para el corte que está haciendo** para contestar y agendar, y un corte de 20 minutos termina durando 40. Además no tiene forma fácil de saber cuánta plata hizo en el día, la semana o el mes.

## La solución (MVP)

Una web app instalable en el celular (PWA) que usa **solo el barbero** (con login). En el MVP **el cliente no agenda solo**: le sigue escribiendo al barbero, y el barbero agenda (por voz o a mano) y le devuelve una confirmación por WhatsApp.

**Panel del barbero:**
   - **Hoy**: el siguiente cliente, la agenda del día y lo ganado hoy. Puede marcar citas como hechas, no asistió o canceladas.
   - **Calendario**: vista de día, semana y mes. Puede agendar a alguien tocando un espacio libre y bloquear horas.
   - **Ganancias**: total del día, la semana y el mes, gráfica por día y estadísticas básicas.
   - **Ajustes**: servicios con precio y duración, horario semanal (con almuerzo), dirección y el texto de la confirmación.
   - **Reserva por voz (prioridad #1 del barbero)**: un botón flotante de micrófono en el panel. Dice *"agéndame a Juan mañana a las 4 para corte"*, la app entiende la frase, le muestra una tarjeta de confirmación y él confirma con un toque, sin soltar la máquina por más de 3 segundos.
   - **Confirmación para el cliente**: al agendar, la app genera una **imagen** con los datos de la cita (barbería, cliente, día, hora, servicio, dirección y "llega 5 minutos antes") y un **texto** listo para mandar. Con un toque se abre WhatsApp para enviárselo al cliente.

## Prioridades (lo que pidió el barbero)

| Prioridad | Funcionalidad | Por qué |
|---|---|---|
| **P0** | **Agendar con el micrófono** | Es lo que pidió: no soltar la máquina para agendar |
| **P0** | **Agenda con visibilidad de huecos**: ver de un vistazo qué horas tiene **libres** y qué horas están **ocupadas, con qué cliente y qué servicio** (día y semana) | Para responder "¿tienes a las 4?" sin pensar |
| P1 | **Confirmación para compartir por WhatsApp** (imagen + texto) | Que el cliente tenga la hora clara y llegue a tiempo; se ve profesional |
| P1 | Ganancias | Lo pidió, y sale casi gratis de las citas `DONE` |
| P2 | PWA instalable, bloqueos de tiempo, búsqueda de clientes | Pulido |

> **Decisión de Yaider:** la página pública para que el cliente reserve solo **no va en el MVP**. Solo agenda el barbero.

El plan de implementación (`07`) construye primero todo lo P0, de punta a punta (base de datos y frontend), antes de tocar lo P1.

## Usuarios

| Usuario | Dispositivo | Qué necesita |
|---|---|---|
| **Barbero** | Celular, con las manos ocupadas | Ver de un vistazo quién sigue. Todo a uno o dos toques, con botones grandes. |
| **Cliente** | No usa la app. Recibe por WhatsApp la imagen y el texto de confirmación | Saber claramente el día, la hora y dónde es. |

## Alcance del MVP

**Entra:**
- Registro y login del barbero (email y contraseña).
- CRUD de servicios (nombre, duración, precio, color).
- Horario semanal por bloques (permite almuerzo) y bloqueos puntuales (time-off).
- Cálculo de horas disponibles.
- Citas: crear desde el panel, reprogramar, cambiar estado.
- **Reserva por voz con confirmación** (ver `08-reserva-por-voz.md`).
- **Confirmación de la cita para compartir por WhatsApp** (imagen PNG + texto).
- Ganancias por día, semana y mes.
- PWA instalable (manifest e ícono).

**No entra** (fase 2 o después):
- Página pública para que el cliente reserve solo (link de reservas).
- Bot de WhatsApp (Cloud API de Meta con tope de ~950 mensajes al mes para no pagar).
- Recordatorios automáticos al cliente.
- Pagos en línea.
- Varios barberos en una misma barbería (en el MVP, 1 cuenta = 1 barbero).
- Envío automático de mensajes (la confirmación la manda el barbero desde su WhatsApp, con un toque).
- App nativa en tiendas.

## Flujos principales

### F1 — El barbero se registra y se configura
1. Se registra con nombre, email, contraseña y nombre de la barbería.
2. Crea sus servicios: Corte $25.000 / 30 min, Barba $15.000 / 20 min, Corte + barba $35.000 / 45 min.
3. Define su horario: lunes a sábado de 10:00 a 12:30 y de 13:30 a 19:00; domingo cerrado.
4. (Opcional) pone la dirección de la barbería y ajusta el texto de la confirmación.

### F3 — El barbero trabaja el día
1. Abre la app (instalada como PWA) y ve **Hoy**: siguiente cliente arriba y la agenda abajo.
2. Al terminar un corte, toca ✓ y la cita pasa a `DONE`. "Ganado hoy" se actualiza.
3. Si alguien no llegó, marca "No asistió".

### F4 — El barbero agenda a alguien que llegó o lo llamó
1. En Calendario toca un espacio libre (o el botón "+").
2. Escoge servicio, busca al cliente por nombre o teléfono (o lo crea) y confirma.
3. Aparece **"Enviar confirmación"** (ver F7).

### F4b — El barbero agenda por voz, en medio de un corte (el flujo más importante)
1. Toca el botón rojo del micrófono (visible en todas las pantallas del panel).
2. Dice: *"Agéndame a Carlos mañana a las 4 para corte y barba"*. Ve la transcripción en vivo.
3. La app muestra una tarjeta: **Carlos Gómez · Corte + barba · Mañana 4:00 p. m. · $35.000** y botones **Confirmar** y **Editar**.
   - Si esa hora está ocupada, la tarjeta lo dice y ofrece las 3 horas libres más cercanas.
   - Si hay dos "Carlos", le pide escoger. Si no existe, lo crea como cliente nuevo (sin teléfono).
   - Si no entendió algo (falta la hora, por ejemplo), lo marca y deja completarlo con un toque.
4. Toca **Confirmar** y la cita queda creada con `source = VOICE`.
5. Aparece **"Enviar confirmación"** (ver F7). Puede mandarla en ese momento o después, cuando termine el corte.

### F5 — El barbero bloquea tiempo
1. En Calendario o en Ajustes crea un bloqueo ("hoy salgo a las 4").
2. Si hay citas en ese rango, la app le avisa cuáles quedan en conflicto (no las cancela sola).

### F6 — El barbero revisa sus ganancias
1. En Ganancias escoge Día, Semana o Mes.
2. Ve el total, el cambio frente al periodo anterior, la gráfica por día, el número de servicios, el ticket promedio, el mejor día y los no-shows.

### F7 — El barbero le manda la confirmación al cliente
1. Justo después de agendar (o desde el detalle de cualquier cita `BOOKED`) toca **Enviar confirmación**.
2. Ve la vista previa de la imagen: nombre de la barbería, "¡Tu cita quedó agendada!", nombre del cliente, día y hora en grande, servicio y precio, dirección y la nota ("Llega 5 minutos antes").
3. Toca **Compartir imagen**: se abre el menú de compartir del celular, escoge WhatsApp y luego el chat del cliente.
   - O toca **Enviar texto a {cliente}**: si el cliente tiene teléfono, abre directo su chat de WhatsApp con el texto ya escrito.
4. El texto también queda copiado al portapapeles, por si WhatsApp no lo pega junto a la imagen.

## Criterios de éxito del MVP

- El barbero deja de usar las notas del celular para agendar.
- Agendar por voz, de que toca el micrófono a que confirma, toma menos de 15 segundos.
- Mandar la confirmación al cliente toma menos de 10 segundos.
