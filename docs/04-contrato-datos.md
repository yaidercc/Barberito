# 04 — Contrato de datos (Supabase)

> Fuente de verdad de **cómo el front habla con Supabase**: qué tablas puede tocar directo, qué funciones RPC existen (firma, reglas, errores), qué devuelve la Edge Function de voz y cómo se arma la confirmación para el cliente.
> Si algo cambia, se cambia **primero aquí**.

---

## 1. Convenciones

| Tema | Regla |
|---|---|
| Cliente | Un único `createClient(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)` en `shared/lib/supabase.ts`, tipado con `Database` (generado) |
| Nombres | Se usan los nombres de la BD (`snake_case`) tal cual en el front, con los tipos generados. **No** se mapea a camelCase (menos código, menos errores) |
| Fecha-hora | `timestamptz`, que llega como ISO string. Se guarda y viaja en UTC; se muestra en la zona del barbero |
| Fecha sola | `date` → `"YYYY-MM-DD"`, interpretada en la zona del barbero |
| Hora sola | `time` → `"HH:mm:ss"` desde la BD; el front muestra `HH:mm` |
| Día de la semana | ISO: 1 = lunes … 7 = domingo |
| Plata | `integer` en COP. En pantalla: `Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })` |
| Teléfono | Se guarda `+573001234567`. La función SQL `normalize_phone(text)` lo normaliza (10 dígitos → `+57` + dígitos). El front también valida el formato antes de enviar |
| Zona horaria | `barbers.timezone` (default `America/Bogota`). **Las funciones SQL convierten con `AT TIME ZONE barber.timezone`**, nunca con la zona del servidor |
| Seguridad | Funciones: `security invoker`, o `security definer` + `set search_path = public` con chequeo explícito de `auth.uid()`. `grant execute` solo a `authenticated`; **nada** para `anon` |

## 2. Errores

Las funciones SQL lanzan errores de negocio así:
```sql
raise exception 'SLOT_TAKEN' using detail = 'Ese horario ya no está disponible', errcode = 'P0001';
```
`supabase-js` devuelve `error = { code: 'P0001', message: 'SLOT_TAKEN', details: '...' }`.

`shared/lib/errors.ts` lo convierte a `AppError { code, message }`:

| Origen | `AppError.code` | Mensaje para el usuario |
|---|---|---|
| `P0001` + message = código | el código del message | `details` |
| `23P01` (exclusion violation) | `SLOT_TAKEN` | "Ese horario ya no está disponible" |
| `42501` o RLS | `UNAUTHORIZED` | "No tienes permiso" |
| Auth `invalid_credentials` | `INVALID_CREDENTIALS` | "Correo o contraseña incorrectos" |
| Auth `user_already_exists` | `EMAIL_TAKEN` | "Ya existe una cuenta con ese correo" |
| Edge Function 503 | `VOICE_UNAVAILABLE` | "La voz no está disponible ahora" |
| Cualquier otro | `UNKNOWN` | "Algo salió mal, intenta de nuevo" |

Códigos de negocio que lanzan las funciones:

| Código | Cuándo |
|---|---|
| `NOT_FOUND` | El recurso no existe o no es del barbero |
| `SLOT_TAKEN` | Se cruza con otra cita (o lo rechaza el constraint) |
| `TIME_OFF_CONFLICT` | Se cruza con un bloqueo |
| `OUTSIDE_WORKING_HOURS` | Fuera del horario laboral (el barbero puede forzarlo, ver `create_appointment`) |
| `IN_THE_PAST` | Empieza antes de ahora (con 5 minutos de margen) |
| `SERVICE_INACTIVE` | Servicio desactivado o de otro barbero |
| `INVALID_STATUS_TRANSITION` | Transición no permitida |
| `CLIENT_REQUIRED` | No vino ni `p_client_id` ni `p_client_name` |
| `INVALID_PHONE` | Teléfono que no se puede normalizar |
| `VALIDATION_ERROR` | Datos inválidos (bloques que se cruzan, etc.) |

---

## 3. Auth (Supabase Auth)

```ts
// Registro: el trigger crea la fila en barbers
await supabase.auth.signUp({
  email, password,
  options: { data: { name: 'Juan Pérez', shop_name: 'Barbería Cabrera' } },
});
await supabase.auth.signInWithPassword({ email, password });
await supabase.auth.signOut();
supabase.auth.onAuthStateChange((_event, session) => { /* AuthProvider */ });
```
- Contraseña de mínimo 8 caracteres (`[auth] minimum_password_length = 8` en `config.toml`).
- **Confirmación de email desactivada en el MVP** (`[auth.email] enable_confirmations = false`), para que el barbero entre de una.

---

## 4. Tablas (acceso directo con `supabase-js` + RLS)

Todas filtran solas por `auth.uid()` gracias a RLS. Igual, **siempre** pasar filtros explícitos de rango para no traer de más.

### barbers (perfil)
```ts
supabase.from('barbers').select('*').single();
supabase.from('barbers').update({ name, shop_name, address, confirmation_note, slot_interval_min }).eq('id', uid);
```

### services
```ts
supabase.from('services').select('*').order('name');                    // + .eq('is_active', true) para los activos
supabase.from('services').insert({ barber_id: uid, name, duration_min, price, color });
supabase.from('services').update({ name, duration_min, price, color, is_active }).eq('id', id);
```
Cambiar precio o duración **no** toca citas existentes (tienen su propio `price` y `ends_at`).

### working_hours (solo lectura directa)
```ts
supabase.from('working_hours').select('weekday, start_time, end_time').order('weekday').order('start_time');
```
Para guardar → RPC `replace_working_hours`.

### time_off
```ts
supabase.from('time_off').select('*').lt('starts_at', toUtc).gt('ends_at', fromUtc).order('starts_at');
supabase.from('time_off').insert({ barber_id: uid, starts_at, ends_at, reason });
supabase.from('time_off').delete().eq('id', id);
```
Después de crear un bloqueo, el front consulta las citas `BOOKED` en ese rango y, si hay, muestra "Estas citas quedan en conflicto: …" (no se cancelan solas).

### clients
```ts
supabase.from('clients').update({ name, phone }).eq('id', id);
```
Para buscar → RPC `search_clients`. Se crean dentro de `create_appointment`.

### appointments (solo lectura directa)
Select estándar (úsalo en todas partes para que la forma sea la misma):
```ts
const APPOINTMENT_SELECT =
  'id, starts_at, ends_at, price, status, source, notes, created_at, client:clients(id, name, phone), service:services(id, name, color, duration_min)';

supabase.from('appointments').select(APPOINTMENT_SELECT)
  .gte('starts_at', fromUtc).lt('starts_at', toUtc)
  .in('status', ['BOOKED', 'DONE'])
  .order('starts_at');
```
Crear, mover o cambiar estado → **solo RPC**.

---

## 5. RPC del panel (rol `authenticated`)

Todas validan internamente que lo que tocan sea de `auth.uid()`.

### `replace_working_hours(p_blocks jsonb) returns setof working_hours`
- `p_blocks`: `[{ "weekday": 1, "start_time": "10:00", "end_time": "12:30" }, …]`. Un día sin bloques = cerrado.
- En una transacción: borra los bloques del barbero e inserta los nuevos.
- Valida: `start_time < end_time`, minutos múltiplos de 5 y que no se crucen (el constraint lo garantiza; traducir a `VALIDATION_ERROR` con un detalle legible).

### `available_slots(p_service_id uuid, p_date date) returns table(starts_at timestamptz, ends_at timestamptz)`
Modo **panel** del algoritmo (ver `05-disponibilidad.md`): `not_before = now()`, sin límite de ventana.

### `create_appointment(...) returns appointments`
```sql
create_appointment(
  p_service_id   uuid,
  p_starts_at    timestamptz,
  p_client_id    uuid  default null,  -- cliente existente
  p_client_name  text  default null,  -- o cliente nuevo
  p_client_phone text  default null,  -- opcional en el panel
  p_notes        text  default null,
  p_source       appointment_source default 'PANEL',  -- 'PANEL' | 'VOICE'
  p_allow_outside_hours boolean default false
)
```
Reglas:
1. Cliente: `p_client_id` (debe ser del barbero) **o** `p_client_name`. Con teléfono: upsert por `(barber_id, phone normalizado)` (si existe, actualiza el nombre). Sin teléfono: crea un cliente nuevo. Ninguno de los dos → `CLIENT_REQUIRED`.
2. Servicio activo del barbero, si no `SERVICE_INACTIVE`.
3. `ends_at = p_starts_at + duration_min`, `price = service.price`. **Nunca** vienen del front.
4. `IN_THE_PAST` si `p_starts_at < now() - interval '5 minutes'` (margen para agendar "ya").
5. Fuera de horario → `OUTSIDE_WORKING_HOURS`, salvo `p_allow_outside_hours = true` (el front lo pide con un "¿Agendar igual fuera de horario?").
6. Cruce con time-off → `TIME_OFF_CONFLICT`. Cruce con cita → `SLOT_TAKEN` (y el constraint `23P01` como red de seguridad).
7. `p_source` solo puede ser `PANEL` o `VOICE`.

### `reschedule_appointment(p_id uuid, p_starts_at timestamptz, p_service_id uuid default null, p_notes text default null) returns appointments`
- Solo si `status = 'BOOKED'`, si no `INVALID_STATUS_TRANSITION`.
- Si cambia el servicio, recalcula `ends_at` **y** `price`.
- Valida igual que `create_appointment`, excluyendo la propia cita.

### `set_appointment_status(p_id uuid, p_status appointment_status) returns appointments`

| Desde | Hacia |
|---|---|
| `BOOKED` | `DONE`, `NO_SHOW`, `CANCELLED` |
| `DONE` | `BOOKED` (deshacer) |
| `NO_SHOW` | `BOOKED` (deshacer) |
| `CANCELLED` | `BOOKED` **solo si el hueco sigue libre** (el "Deshacer" de la voz y del cancelar) |

Otra transición → `INVALID_STATUS_TRANSITION`.

### `search_clients(p_query text) returns table(id uuid, name text, phone text, appointments_count int, last_visit_at timestamptz)`
- Busca por nombre sin tildes ni mayúsculas (`unaccent(lower(name)) like '%' || unaccent(lower(p_query)) || '%'`) o por teléfono (dígitos).
- `last_visit_at` = última cita `DONE`. Orden: `last_visit_at desc nulls last`, nombre. Máximo 20.

---

## 6. Confirmación para el cliente (solo front, sin endpoint)

No necesita nada nuevo en Supabase: se arma con la cita (`APPOINTMENT_SELECT`) y el perfil (`barbers`: `shop_name`, `address`, `confirmation_note`, `timezone`). Detalle en `09-confirmacion-whatsapp.md`.

```ts
type ConfirmationData = {
  shopName: string;
  address: string | null;
  note: string;              // barbers.confirmation_note
  clientName: string;        // solo el primer nombre en el saludo
  clientPhone: string | null;
  serviceName: string;
  price: number;
  startsAt: string;          // ISO UTC
  endsAt: string;
  timezone: string;
};
buildConfirmationText(data): string                 // texto para WhatsApp (puro, con tests)
renderConfirmationImage(data): Promise<Blob>        // PNG 1080×1350 con <canvas>
whatsappUrl(text, phone | null): string             // https://wa.me/573001234567?text=...  o  https://wa.me/?text=...
```

---

## 7. Lógica en el front (funciones puras con tests)

### Agenda — `features/agenda/lib/build-agenda.ts`
Entrada: `working_hours`, citas `BOOKED` + `DONE` del rango (con `APPOINTMENT_SELECT`), `time_off` del rango, `timezone`, `from`, `to`.
Salida por día:
```ts
type AgendaItem =
  | { type: 'appointment'; startsAt: Date; endsAt: Date; appointment: AppointmentRow }
  | { type: 'free';        startsAt: Date; endsAt: Date; minutes: number }
  | { type: 'timeOff';     startsAt: Date; endsAt: Date; timeOff: TimeOffRow };

type AgendaDay = {
  date: string;                  // YYYY-MM-DD local
  isWorkingDay: boolean;
  workingBlocks: { startsAt: Date; endsAt: Date }[];
  items: AgendaItem[];           // ordenados, sin solaparse
  summary: { appointments: number; freeMinutes: number; bookedMinutes: number; expectedRevenue: number };
};
```
Reglas y casos de prueba en `05-disponibilidad.md`.

### Ganancias — `features/earnings/lib/summarize.ts`
Entrada: citas `DONE` y `NO_SHOW` del periodo actual **y** del anterior (una sola consulta con el rango completo), `period: 'day' | 'week' | 'month'`, `date`, `timezone`.
Salida:
```ts
{
  period, from, to,              // YYYY-MM-DD; semana = lunes a domingo
  total, servicesCount, averageTicket, noShowsCount,
  previousTotal, changePct,      // changePct null si previousTotal = 0; 1 decimal
  bestDay: { date, total } | null,
  breakdown: { date, total, count }[]   // un elemento por día, incluidos los días en 0
}
```
- Solo `DONE` suma. Agrupar por día **en la zona del barbero** (una cita a las 8 p. m. en Bogotá es 1 a. m. UTC del día siguiente).
- Tests: semana con días en 0, cita de las 8 p. m., `changePct` con anterior en 0 y mes de 28, 30 y 31 días.

---

## 8. Edge Function `voice-interpret`

`supabase.functions.invoke('voice-interpret', { body: { transcript } })`. Requiere sesión (JWT verificado por Supabase).

**Request**
```json
{ "transcript": "agéndame a carlos mañana a las 4 para corte y barba" }
```
`transcript`: 1–500 caracteres. Si no, 400.

**Response 200** (no crea nada; el barbero confirma con `create_appointment(..., p_source => 'VOICE')`)
```json
{
  "intent": "CREATE_APPOINTMENT",
  "draft": {
    "client_name": "Carlos",
    "client_matches": [
      { "id": "uuid-1", "name": "Carlos Gómez", "phone": "+573001234567" },
      { "id": "uuid-2", "name": "Carlos Ruiz",  "phone": null }
    ],
    "service": { "id": "uuid", "name": "Corte + barba", "duration_min": 45, "price": 35000 },
    "date": "2026-11-18",
    "time": "16:00",
    "starts_at": "2026-11-18T21:00:00.000Z",
    "ends_at": "2026-11-18T21:45:00.000Z",
    "notes": null
  },
  "check": {
    "is_available": false,
    "conflict": { "type": "appointment", "label": "Ocupado con Andrés Mejía (Barba)" },
    "alternatives": [
      { "starts_at": "2026-11-18T20:30:00.000Z", "ends_at": "2026-11-18T21:15:00.000Z" }
    ]
  },
  "missing": [],
  "confidence": "high"
}
```
- `intent = UNKNOWN` → `draft: null`, `check: null`.
- `conflict.type`: `appointment` | `timeOff` | `outsideWorkingHours` | `past`.
- `alternatives`: hasta 3 slots del mismo día, los más cercanos a la hora pedida (de `available_slots`).
- `missing`: subconjunto de `["client", "service", "date", "time"]`.
- **503** `{ "code": "VOICE_UNAVAILABLE" }` si falla Claude, se pasa el timeout o falta la API key.

Detalle de implementación en `08-reserva-por-voz.md`.
