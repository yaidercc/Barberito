## Context

La base tiene todas las funciones necesarias desde la fase 2, y el front tiene sesión, rutas, errores y `useBarber` desde la fase 3. Aquí se crean además las piezas compartidas que la fase 3 dejó pendientes.

Comprobado antes de diseñar:

| Situación | Resultado |
|---|---|
| Mover una cita de 30 min cuyo servicio pasó a 60 | `reschedule_appointment` conserva 30, pero `available_slots` ofrece horas para 60 |
| Mover una cita de un servicio desactivado | Se puede, pero `available_slots` falla con `SERVICE_INACTIVE` |
| Texto sobre los colores azul y verde | Ni blanco (4,26 y 4,25) ni negro (4,42 y 4,44) llegan a 4,5 |
| Plata con `Intl` en formato moneda | Da `$ 25.000`, con espacio |
| `<dialog>` en jsdom | No tiene `showModal`: los tests necesitan un reemplazo mínimo |

## Goals / Non-Goals

**Goals:**
- Que el formulario y el armado de la agenda sirvan tal cual para la voz (fase 5).
- Que las reglas de la agenda sean funciones puras, probadas sin navegador ni base de datos.

**Non-Goals:**
- Arrastrar citas para moverlas.
- Una librería de calendario o de componentes.

## Decisions

### 1. Archivos

```
frontend/src/
  features/
    agenda/
      api/          agenda.api.ts, appointments.api.ts, time-off.api.ts
      hooks/        useAgenda, useSlots, useAppointmentMutations, useTimeOffMutations
      lib/          build-agenda.ts, agenda-types.ts
      components/   DayTimeline, AppointmentRow, FreeRow, TimeOffRow,
                    AppointmentFormSheet, SlotPicker, AppointmentSheet,
                    TimeOffFormSheet, TimeOffSheet
    today/          pages/TodayPage, components/NextClientCard
    calendar/       pages/CalendarPage, hooks/useCalendarParams,
                    lib/week-layout.ts, components/WeekView, MonthView
    services/       api/services.api.ts, hooks/useServices
    clients/        api/clients.api.ts, hooks/useClientSearch, components/ClientPicker
  shared/
    hooks/          useNow, useDebouncedValue
    lib/            intervals.ts, dates.ts (se amplía), money.ts
    ui/             Sheet, Toast, Tabs, Chip, IconButton
```

Lo que usan Hoy y Calendario vive en `agenda`. `today` y `calendar` no se importan entre sí.

### 2. Datos

`useAgenda({ from, to })` pide a la vez horario, citas (`BOOKED` y `DONE`) y bloqueos del rango, y arma los días con `buildAgenda`. Las fechas del rango son locales del barbero y se convierten a UTC con `date-fns-tz`.

Claves: `['agenda', from, to]`, `['slots', servicio, fecha, cita]`, `['clients', texto]`, `['services']`. Todo cambio en citas o bloqueos invalida `agenda` y `slots`; agendar invalida también `clients`.

Al volver a la app, React Query vuelve a pedir la agenda. No hay tiempo real: lo usa una sola persona.

### 3. Armar la agenda

```ts
buildAgenda({ from, to, timezone, workingHours, appointments, timeOff, now }): AgendaDay[]

type AgendaItem =
  | { type: 'appointment'; start: Date; end: Date; appointment: Appointment }
  | { type: 'free';        start: Date; end: Date; isPast: boolean }
  | { type: 'timeOff';     start: Date; end: Date; timeOff: TimeOff };

type AgendaDay = {
  date: string;              // YYYY-MM-DD en la zona del barbero
  workingBlocks: Range[];    // vacío: día cerrado
  items: AgendaItem[];
  summary: { appointments: number; freeMinutes: number; bookedMinutes: number; earned: number };
};
```

- Las citas mandan sobre los bloqueos: a un bloqueo se le recorta lo que ocupa una cita.
- Un hueco en curso se parte en `now`: una parte pasada y otra libre.
- `useNow` cambia cada minuto y al volver a la app. Con él se recalcula la agenda sin volver a pedir datos, y se detecta el cambio de día.

### 4. Horas al mover (migración)

`available_slots` conserva su firma. Si `p_exclude_appointment` es una cita propia y su servicio es `p_service_id`, usa la duración de la cita y no exige que el servicio esté activo. En cualquier otro caso sigue igual. Se hace en SQL para no tener dos cálculos de horas libres.

### 5. Formulario

Un solo `AppointmentFormSheet` para agendar y mover. Las horas de `available_slots` salen como botones, separadas en mañana y tarde, y debajo "Otra hora" abre un campo de hora.

"Otra hora" es necesaria: `available_slots` nunca ofrece horas fuera del horario, así que sin ella el barbero no podría agendar de noche ni a las 4:07.

| Respuesta | Qué hace el formulario |
|---|---|
| `OUTSIDE_WORKING_HOURS` | Pregunta y, si acepta, repite con `p_allow_outside_hours` |
| `SLOT_TAKEN`, `TIME_OFF_CONFLICT`, `IN_THE_PAST` | Muestra el motivo, quita la hora escogida y vuelve a pedir las horas |
| `INVALID_PHONE` | Muestra el motivo en el teléfono |
| Otro | Muestra el motivo |

La hora sugerida es la primera disponible desde la hora tocada, dentro del hueco.

Al mover, `p_service_id` solo se envía si cambió, y las notas siempre.

**Teléfono repetido:** `create_appointment` cambia el nombre del cliente que ya tenía ese teléfono. Para que no sorprenda, el formulario busca el teléfono con `search_clients` y avisa antes de guardar.

### 6. Semana

CSS grid, con posiciones calculadas en `week-layout.ts` (función pura con tests). Escala de **72 px por hora**: una cita de 20 minutos mide 24 px. Con los 60 px del plan mediría 20, por debajo del mínimo recomendado para tocar.

Los bloques son botones con el primer nombre del cliente a la vista y todos los datos en su nombre accesible.

**Colores:** fondo oscuro teñido, franja del color del servicio y texto crema, igual que en la lista del día. El mockup los pinta de color sólido, pero así el azul y el verde no se leen bien.

### 7. Paneles y avisos

`Sheet` usa el elemento nativo `<dialog>`: el navegador ya atrapa el foco, cierra con Esc y, en Chrome para Android, con el botón atrás. Un formulario con cambios no se cierra tocando afuera.

`Toast` muestra un aviso a la vez, durante 8 segundos, encima de la barra.

### 8. Tests

- **Funciones puras:** `build-agenda` (todos los escenarios de la línea de tiempo), `intervals`, `week-layout`, `money` y `dates`.
- **Componentes:** formulario, acciones con deshacer, buscador de clientes, bloqueos y navegación del calendario, simulando los `*.api.ts`.
- **Base de datos:** los escenarios nuevos de `disponibilidad` en `available_slots.test.sql`.
- **En el navegador, con la cuenta demo:** el recorrido completo y las medidas a 390 px.

### 9. Diferencias con la documentación de partida

Para que Yaider las apruebe o las cambie:

1. **Horas al mover** según la duración de la cita. Requiere una migración que el plan no tenía.
2. **"Otra hora"** en el formulario, para poder agendar fuera de horario.
3. **Semana a 72 px por hora** en vez de 60, y bloques con franja de color en vez de color sólido.
4. **Aviso de teléfono repetido** antes de cambiarle el nombre a un cliente.
5. **El hueco en curso se parte** en la hora actual. El contrato lo mostraba completo, con tiempo que ya pasó.
6. **Sin botón "Enviar confirmación"** hasta la fase 7. El plan lo pedía deshabilitado.
7. **Los bloqueos se quitan desde la agenda.** El plan solo decía cómo crearlos.

## Risks / Trade-offs

- [Una cita marcada como "No asistió" o cancelada desaparece de la agenda, y pasado el aviso no hay cómo recuperarla en la app] → Aceptado en el MVP: se agenda de nuevo. En la fase 8 se puede mostrar a quienes no asistieron.
- [Un bloqueo totalmente fuera del horario no se ve en la agenda y no se puede quitar] → Solo afecta citas fuera de horario, y ahí el formulario dice que esa hora está bloqueada.
- [Una semana con citas muy temprano o muy tarde se hace larga] → Se desplaza hacia abajo; los encabezados de los días quedan fijos.
- [Es la fase más grande] → Las tareas van de las funciones puras a las pantallas, y cada una deja la app funcionando.
