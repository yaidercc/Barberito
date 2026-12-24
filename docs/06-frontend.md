# 06 — Frontend: pantallas, rutas y diseño

Mockups en `design/screens/` (abre los `.png`; los `.html` son la fuente). La pantalla `05-reserva-cliente` **no** va en el MVP. Son **referencia visual**: los datos son de ejemplo. Lo que manda en comportamiento es este documento y `01-producto.md`.

## Design tokens (Tailwind v4, `src/styles/index.css`)

```css
@import "tailwindcss";

@theme {
  --color-ink: #121110;          /* fondo de la TabBar */
  --color-bg: #1A1918;           /* fondo del panel */
  --color-card: #24221F;         /* tarjetas */
  --color-card-2: #2E2B27;       /* tarjeta resaltada, bordes */
  --color-line: #3A3631;         /* separadores, barras inactivas */
  --color-cream: #F3EBDD;        /* texto principal en oscuro; fondo de la página pública */
  --color-muted: #B5AB9C;        /* texto secundario en oscuro */
  --color-faint: #8F877B;        /* etiquetas pequeñas */
  --color-red: #D93A2B;          /* acción principal, servicio "red", micrófono */
  --color-red-ink: #B3261E;      /* rojo sobre fondo claro (contraste AA) */
  --color-blue: #3D7CC9;         /* servicio "blue" */
  --color-gold: #D4A83A;         /* plata, servicio "gold", pestaña activa */
  --color-ok: #6FC48F;           /* hecho, libre */
  --color-warn: #E0A030;         /* faltan datos, confianza baja */
  --color-bad: #F08A7E;          /* no asistió, cerrado */

  --font-display: "Bebas Neue", sans-serif;   /* títulos, horas, números grandes */
  --font-sans: "Inter", system-ui, sans-serif;
  --font-logo: "Rye", serif;                  /* solo el nombre de la barbería en la página pública */
}
```
Fuentes desde Google Fonts (`<link>` en `index.html`). Nota: los PNG de `design/` se generaron sin acceso a Google Fonts, así que los títulos se ven en Inter. **En la app real los títulos, las horas y los números grandes van en Bebas Neue.**

**Acento de marca:** franja de "poste de barbero" de 6 px arriba de cada pantalla:
`repeating-linear-gradient(135deg, red 0 12px, cream 12px 24px, blue 24px 36px, cream 36px 48px)`.

**Colores de servicio** (`services.color`): red, blue, gold, green (`#2E8B57`), purple (`#8E6CC9`). Siempre acompañados del nombre del servicio (no solo el color).

## Principios de UI

- **Mobile first** (390 px). Panel oscuro, página pública clara.
- Targets táctiles de **48 px** como mínimo. El barbero tiene las manos ocupadas.
- Lo importante se lee en 2 segundos: nombre y hora en grande.
- Todo con elementos reales: `<button>`, `<a>`, `<input>` + `<label>`. `aria-label` en los botones de solo ícono. Contraste AA.
- Estados vacíos, de carga (skeletons) y de error en cada pantalla.
- Formatos: hora `4:00 p. m.` (`date-fns`, locale `es`), fecha `mar 18 nov`, plata `$25.000`.

## Rutas

| Ruta | Pantalla | Acceso |
|---|---|---|
| `/login`, `/registro` | Login y registro | Público (si hay sesión → `/app/hoy`) |
| `/app/hoy` | Hoy | Privado |
| `/app/calendario` | Calendario (`?vista=dia|semana|mes&fecha=YYYY-MM-DD`) | Privado |
| `/app/ganancias` | Ganancias (`?periodo=dia|semana|mes`) | Privado |
| `/app/ajustes` | Ajustes | Privado |
| `/` | Redirige a `/app/hoy` o a `/login` | — |

`AppLayout` (panel): franja de poste + `<Outlet/>` + **`VoiceFab`** flotante + `TabBar` fija abajo (Hoy · Calendario · Ganancias · Ajustes).

## Pantallas

### 1. Hoy (`design/screens/01-hoy.png`) — P0
Datos: `useAgenda({ from: hoy, to: hoy })`.
- Encabezado: fecha larga ("Martes, 22 de diciembre") y "Ganado hoy" en dorado (suma de `DONE` de hoy).
- **Tarjeta "Siguiente cliente"** (roja): la próxima cita `BOOKED` desde ahora. Nombre grande, servicio, duración, hora y "en 12 min" (se actualiza cada minuto). Sin próximas → "No tienes más citas hoy".
- **Línea de tiempo del día** con los `AgendaItem`:
  - `appointment`: franja de color del servicio, hora, nombre del cliente, servicio y precio. Las `DONE` atenuadas con el texto "Hecho". La en curso o la siguiente, resaltada con borde rojo.
    - Acciones (botón ✓ visible y menú "…"): **Hecho**, **No asistió**, **Cancelar**, **Mover** y **Enviar confirmación**. Cada una con "Deshacer" en un toast.
  - `free`: fila punteada "**Libre** · 3:30 – 5:00 p. m. · 1 h 30 min" con un botón **+ Agendar** que abre `NewAppointmentSheet` con esa hora preseleccionada. Las pasadas, en gris y sin botón.
  - `timeOff`: fila gris rayada "Bloqueado · motivo".
- Día cerrado → estado vacío "Hoy no trabajas" con botón para ver el calendario.

### 2. Calendario (`design/screens/02-calendario.png`) — P0
Datos: `useAgenda({ from, to })` del rango visible.
- Pestañas **Día / Semana / Mes**. Flechas anterior/siguiente y botón "Hoy".
- **Día**: la misma línea de tiempo de "Hoy", pero para cualquier fecha.
- **Semana** (la principal para "¿tengo un hueco el jueves?"): grid con columnas = días (lunes a sábado, más domingo si tiene horario o citas) y filas = horas del horario laboral (de la hora mínima a la máxima de la semana), con 60 px por hora.
  - Bloques posicionados por hora y duración: citas con el color del servicio, el nombre del cliente y la hora; time-off gris rayado; **libres en verde muy tenue** con el texto "Libre" si caben (altura ≥ 24 px).
  - Fuera del horario laboral (almuerzo, antes de abrir): fondo más oscuro.
  - Línea roja de "ahora" en el día actual.
  - Tocar una cita abre `AppointmentSheet` (detalle + acciones). Tocar un libre abre `NewAppointmentSheet` con día y hora (redondeada al `slot_interval_min`).
  - Leyenda de colores de servicio abajo.
- **Mes**: grid de 7 columnas. Cada día muestra el número, la cantidad de citas y una barrita de ocupación (`bookedMinutes / (bookedMinutes + freeMinutes)`). Tocar un día → vista Día.
- Botón "Bloquear tiempo" → `TimeOffSheet` (inicio, fin, motivo; al guardar avisa de las citas en conflicto).

### 3. `NewAppointmentSheet` (bottom sheet, compartido) — P0
Campos: cliente (buscador con `search_clients`, o "Nuevo: nombre + teléfono opcional"), servicio (chips), fecha, hora (chips de `available_slots`; si viene preseleccionada y está libre, ya marcada) y notas.
Guardar → `create_appointment` (`p_source: 'PANEL'`). Al guardar bien, el sheet pasa a un estado "✓ Cita agendada" con el botón **Enviar confirmación** (abre `ShareConfirmationSheet`) y **Listo**. Ante `OUTSIDE_WORKING_HOURS` → "¿Agendar igual fuera de horario?" y reintenta con `p_allow_outside_hours: true`. La voz reutiliza este sheet para el "Editar" y para el caso de error.

### 4. Voz — P0
Ver `08-reserva-por-voz.md`. `VoiceFab` en todas las pantallas del panel.

### 5. Ganancias (`design/screens/03-ganancias.png`) — P1
Datos: citas `DONE` y `NO_SHOW` del periodo actual y del anterior → `summarize()`.
- Pestañas Día / Semana / Mes, con flechas para moverse entre periodos.
- Total grande en dorado, cambio frente al periodo anterior (▲ verde / ▼ rojo; oculto si `changePct` es null).
- Barras por día (la de hoy en rojo, la mejor en dorado), con etiqueta en miles ("125k").
- 4 tarjetas: Servicios, Ticket promedio, Mejor día y No asistieron.

### 6. Ajustes (`design/screens/04-ajustes.png`) — P1 (servicios y horario son P0, ver plan)
- **Servicios y precios**: lista con color, nombre, duración y precio. Agregar, editar y desactivar en un sheet.
- **Horario**: por día de la semana, un interruptor (abre/cerrado) y uno o dos bloques (con el botón "+ Agregar almuerzo"). Guardar → `replace_working_hours`.
- **Agenda**: intervalo de horas para agendar (15/30/60 min).
- **Confirmación para clientes**: dirección de la barbería y la nota final ("Llega 5 minutos antes…"), con vista previa en vivo de la imagen (`ConfirmationPreview`).
- **Perfil**: nombre, nombre de la barbería y cerrar sesión.
- El bloque "Bot de WhatsApp" del mockup **no va** en el MVP.

### 7. Confirmación para el cliente (`design/screens/06-confirmacion.png`) — P1
Ver `09-confirmacion-whatsapp.md`. `ShareConfirmationSheet` se abre:
- justo después de agendar (formulario o voz), con el botón **Enviar confirmación**;
- desde `AppointmentSheet` de cualquier cita `BOOKED` (botón **Enviar confirmación**).

Contenido: vista previa de la imagen y tres botones grandes: **Compartir imagen**, **Enviar texto a {cliente}** (solo si tiene teléfono) y **Descargar imagen**.

### 8. Login y registro — P0
Mismo estilo oscuro, franja de poste y logo. Registro: nombre, nombre de la barbería, email y contraseña (8 o más caracteres). Después del registro → Ajustes, con un aviso "Configura tus servicios y horario".

## PWA — P2
`vite-plugin-pwa` con `registerType: 'autoUpdate'`. Manifest: name "Barber App", `theme_color #1A1918`, `background_color #1A1918`, `display: standalone`, `start_url: /app/hoy`, íconos de 192 y 512 px (tijeras sobre fondo oscuro con la franja de poste). Sin caché offline de datos en el MVP.
