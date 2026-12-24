# 05 — Disponibilidad y agenda (la lógica central)

Dos preguntas distintas:

| Pregunta | Quién la usa | Dónde vive |
|---|---|---|
| "¿A qué horas cabe **este servicio** este día?" | Formulario del panel y voz | **SQL**: `_compute_slots()` + el wrapper `available_slots` |
| "¿Cómo está **mi día**: qué está libre y qué ocupado, con quién?" | Pantallas Hoy y Calendario | **TypeScript** en el front: `buildAgenda()` (función pura) |

La primera está en SQL porque al crear una cita hay que revalidarla del lado del servidor (no se le puede creer al front), y la misma función la usan el formulario, la voz y `create_appointment`. La segunda es solo una vista de los datos del propio barbero: en TS es más fácil de probar y de cambiar.

---

## A. Horas libres en SQL

### Funciones internas (sin `grant` a ningún rol)

```sql
-- Bloques laborales de un día local convertidos a timestamptz
_working_ranges(p_barber_id uuid, p_date date) returns setof tstzrange

-- Candidatos libres para una duración
_compute_slots(
  p_barber_id   uuid,
  p_date        date,          -- día en la zona del barbero
  p_duration    int,           -- minutos
  p_not_before  timestamptz,   -- normalmente now(); en los tests se pasa fijo
  p_exclude_appointment uuid default null   -- para reprogramar
) returns table(starts_at timestamptz, ends_at timestamptz)

-- Motivo por el que un horario no se puede reservar (null = se puede)
_slot_rejection(p_barber_id uuid, p_starts_at timestamptz, p_duration int,
                p_not_before timestamptz, p_exclude_appointment uuid default null)
  returns text   -- 'IN_THE_PAST' | 'OUTSIDE_WORKING_HOURS' | 'TIME_OFF_CONFLICT' | 'SLOT_TAKEN' | null
```

### Algoritmo de `_compute_slots`

1. `tz := barbers.timezone`. `weekday := extract(isodow from p_date)`.
2. Por cada fila de `working_hours` de ese `weekday`:
   `block_start := (p_date + start_time) at time zone tz` y `block_end := (p_date + end_time) at time zone tz`.
   > Ojo: `timestamp sin zona AT TIME ZONE 'America/Bogota'` devuelve `timestamptz`, que es lo que queremos.
3. Candidatos: `generate_series(block_start, block_end - make_interval(mins => p_duration), make_interval(mins => slot_interval_min))`. Así el servicio **cabe completo** en el bloque.
4. Descarta los que se cruzan (`tstzrange(c, c + dur, '[)') && tstzrange(a.starts_at, a.ends_at, '[)')`) con:
   - citas del barbero con `status in ('BOOKED','DONE')` (excepto `p_exclude_appointment`),
   - cualquier `time_off` del barbero.
5. Descarta los que empiezan antes de `p_not_before`.
6. Ordena por `starts_at`.

Tocar el borde **no** es cruce: los rangos son `'[)'` (una cita que acaba a las 15:30 y otra que empieza a las 15:30 está bien).

### Wrapper

`available_slots(p_service_id, p_date)` (rol `authenticated`): toma el barbero de `auth.uid()`, la duración del servicio y llama a `_compute_slots(..., p_not_before => now())`. Sin límite de días hacia adelante.

`create_appointment` y `reschedule_appointment` usan `_slot_rejection` para dar un error claro **antes** de insertar. El constraint `appointments_no_overlap` es la red de seguridad final ante condiciones de carrera.

### Tests pgTAP (`supabase/tests/available_slots.test.sql`)

Barbero en `America/Bogota` (UTC−5, sin horario de verano). Horario de lunes: 10:00–12:30 y 13:30–19:00. Intervalo de 15 min.
Fecha: **lunes 2026-11-16**, pasando `p_not_before` explícito (no depender de `now()`).

| # | Caso | Esperado |
|---|---|---|
| 1 | Domingo (sin bloques) | 0 filas |
| 2 | Lunes sin citas, 30 min | Primer slot 10:00 local (15:00Z). Último de la mañana 12:00; **no** hay 12:15. Primero de la tarde 13:30. Último 18:30 |
| 3 | Servicio de 45 min | Último de la mañana 11:45; 12:00 no cabe |
| 4 | Cita BOOKED 11:00–11:30, 30 min | No hay 10:45, 11:00 ni 11:15. **Sí** 10:30 y 11:30 (bordes) |
| 5 | Cita CANCELLED 11:00–11:30 | No bloquea: 11:00 aparece |
| 6 | Time-off 15:00–17:00, 30 min | 14:30 sí; de 14:45 a 16:45 no; 17:00 sí |
| 7 | `p_not_before` = 14:07 local | Primer slot 14:15 |
| 8 | Intervalo de 30 min | Candidatos 10:00, 10:30… y 13:30, 14:00… |
| 9 | Cita 20:00–20:30 (fuera de horario) | No afecta |
| 10 | Time-off todo el día | 0 filas |
| 11 | `p_exclude_appointment` = la cita del caso 4 | 11:00 vuelve a aparecer |

Otros tests pgTAP obligatorios:
- `create_appointment.test.sql`: crea bien; `SLOT_TAKEN` al cruzar; `price` y `ends_at` salen del servicio; `OUTSIDE_WORKING_HOURS` y el permiso con `p_allow_outside_hours`; upsert de cliente por teléfono; cliente sin teléfono.
- `status.test.sql`: la tabla de transiciones completa, y `CANCELLED → BOOKED` rechazado si el hueco ya se ocupó.
- `rls.test.sql`: el barbero A no ve ni modifica nada del barbero B; `anon` no lee ninguna tabla ni ejecuta ninguna función.

---

## B. Agenda en TypeScript (`features/agenda/lib/build-agenda.ts`)

### Utilidades puras (`shared/lib/intervals.ts`)
```ts
type Range = { start: Date; end: Date };   // semiabierto [start, end)
overlaps(a, b)            // a.start < b.end && b.start < a.end
subtract(base, cuts)      // base menos los cortes → Range[]
clip(range, bounds)       // recorta un rango a los límites
workingRangesFor(date, timezone, workingHours)   // con date-fns-tz: fromZonedTime(`${date}T${time}`, tz)
```

### `buildAgenda({ from, to, timezone, workingHours, appointments, timeOff, now })`
Por cada día de `from` a `to`:
1. `workingBlocks` = bloques del weekday en UTC.
2. Ítems `appointment`: las citas `BOOKED`/`DONE` que empiezan ese día local, **aunque caigan fuera de horario**.
3. Ítems `timeOff`: los time-off **recortados a los `workingBlocks`** (uno fuera de horario no se muestra).
4. Ítems `free`: `subtract(workingBlocks, citas ∪ timeOff)`, solo tramos de **5 minutos o más**.
5. Ordenar por inicio y calcular `summary`.

El front pinta los `free` que ya pasaron (`endsAt <= now`) en gris apagado y sin acción.

### Tests (Vitest)

Mismo barbero y horario. Lunes 2026-11-16.

| # | Caso | Esperado |
|---|---|---|
| A1 | Lunes vacío | 2 `free`: 10:00–12:30 (150 min) y 13:30–19:00 (330 min). El almuerzo no aparece |
| A2 | Cita 10:00–10:30 | `appointment` 10:00–10:30 y luego `free` 10:30–12:30 |
| A3 | Citas 10:00–10:30 y 10:30–11:00 | Dos `appointment` seguidos, sin `free` de 0 min |
| A4 | Cita 10:00–10:30 y otra a las 10:33 | El hueco de 3 min no sale como `free` |
| A5 | Time-off 18:00–21:00 | `timeOff` 18:00–19:00 (recortado). El `free` de la tarde termina a las 18:00 |
| A6 | Cita 19:30–20:00 (fuera de horario) | Sale como `appointment` después del último `free` |
| A7 | Domingo con una cita a las 11:00 | `isWorkingDay: false`, `workingBlocks: []`, la cita sale en `items` |
| A8 | `summary` | `freeMinutes`, `bookedMinutes` y `expectedRevenue` cuadran con los ítems |
| A9 | Rango de 7 días | 7 `AgendaDay` en orden, con fechas locales correctas |
| A10 | Cita a las 7:30 p. m. local (00:30Z del día siguiente) | Pertenece al día **local** de la cita, no al día UTC |
