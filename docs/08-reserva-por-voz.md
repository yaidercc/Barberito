# 08 — Reserva por voz (P0)

> Lo que más pidió el barbero: agendar **sin soltar la máquina**. Toca el micrófono, habla, confirma con un toque.

## Principios

1. **La voz nunca agenda sola.** Interpreta la frase y muestra una tarjeta de confirmación. Con el ruido de las máquinas va a entender mal a veces.
2. **Un toque para confirmar** en el caso feliz. Editar es opcional.
3. **Si algo falla, cae al formulario normal** ya prellenado con lo que sí se entendió. Nunca deja al barbero bloqueado.
4. **Deshacer**: después de confirmar sale un aviso "Agendado ✓ · Deshacer" durante 6 segundos.

## Arquitectura

```
[Botón mic] → Web Speech API (navegador, gratis) → texto
     → supabase.functions.invoke("voice-interpret", { transcript })
          Edge Function: Claude Haiku (tool use) → { intent, client_name, service_id, date, time, notes }
                   + post-proceso determinista: search_clients, starts_at/ends_at, available_slots, alternativas
     ← borrador (draft + check + missing)
[Tarjeta de confirmación] → Confirmar → rpc("create_appointment", { ..., p_source: "VOICE" })
```

¿Por qué IA para interpretar y no regex? Porque la gente habla de mil formas ("ponme a Carlos pa' mañana a las 4", "el viernes a las cuatro y media, barba, Andrés"). Un parser de reglas en español se vuelve inmanejable rápido. Un modelo pequeño (Haiku) cuesta muy poco por frase y responde rápido.
¿Por qué el modelo **no** decide el cliente ni la disponibilidad? Porque eso son datos de la BD: el modelo solo extrae lo que se dijo y la Edge Function y las funciones SQL lo resuelven de forma determinista y con tests.

## Frontend

### Transcripción: Web Speech API

```ts
const SR = window.SpeechRecognition ?? window.webkitSpeechRecognition;
const rec = new SR();
rec.lang = 'es-CO';
rec.interimResults = true;   // transcripción en vivo
rec.continuous = false;      // corta sola al detectar silencio
rec.maxAlternatives = 1;
```
- Funciona en Chrome y Edge (Android y escritorio) y en Safari de iOS (prefijo `webkit`). **No** funciona en Firefox.
- Necesita HTTPS (`localhost` sirve en desarrollo) y permiso de micrófono.
- Encapsular todo en un hook `useSpeechRecognition()` → `{ supported, state: 'idle'|'listening'|'error', interim, final, start(), stop(), error }`.
- **Fallback** si `supported === false` o se niega el permiso: el mismo sheet muestra un input de texto ("Escribe lo que dirías…") y el resto del flujo es idéntico.
- Mientras escucha: si pasan 8 segundos sin resultado, se detiene solo.

### Componentes (`features/voice/`)

| Componente | Qué hace |
|---|---|
| `VoiceFab` | Botón flotante rojo de 64 px, abajo a la derecha, encima del TabBar, **en todas las pantallas del panel** (va en `AppLayout`). `aria-label="Agendar por voz"` |
| `VoiceSheet` | Bottom sheet que maneja los estados (abajo) |
| `DraftCard` | La tarjeta de confirmación |
| `useSpeechRecognition` | El hook de arriba |
| `useInterpretVoice` | `useMutation` → `supabase.functions.invoke("voice-interpret")` |
| `api.ts` | Llamadas HTTP |

### Estados del `VoiceSheet`

1. **Escuchando**: círculo rojo pulsando, la transcripción en vivo en grande, botón "Listo" para cortar y "Cancelar". Una ayuda debajo: *"Ej: Agenda a Juan mañana a las 4 para corte"*.
2. **Interpretando**: spinner y la frase final mostrada.
3. **Borrador** (`DraftCard`):
   ```
   ┌─────────────────────────────────────┐
   │ "agéndame a carlos mañana a las 4…" │  ← transcripción en gris, pequeña
   │                                     │
   │ 👤 Carlos Gómez          [cambiar]  │
   │ ✂  Corte + barba · 45 min · $35.000 │
   │ 📅 Mañana, mar 18 nov · 4:00 p. m.  │
   │                                     │
   │ ✓ Libre                             │  ← verde; o rojo "Ocupado con Andrés (Barba)"
   │                                     │
   │ [   Confirmar   ]   [ Editar ]      │
   └─────────────────────────────────────┘
   ```
   - `client_matches` con 1 → preseleccionado. Con 2 o más → chips para escoger (obligatorio antes de confirmar). Con 0 → "Cliente nuevo: **Carlos**" (se crea al confirmar con `p_client_name`, sin teléfono, con un campo de teléfono opcional).
   - Si `check.isAvailable === false` → mensaje rojo con `conflict.label` y hasta 3 chips con `alternatives` ("3:30", "4:45", "5:00"). Tocar un chip cambia la hora. "Confirmar" queda deshabilitado mientras siga ocupado.
   - Por cada valor de `missing`, una fila en amarillo para completarlo: servicio → chips de servicios; fecha → hoy, mañana o un selector; hora → slots de `rpc("available_slots")`.
   - `confidence === 'low'` → borde amarillo y el texto "Revisa que esté bien".
   - Iconos con `lucide-react`, no emojis (los de arriba son solo ilustrativos).
4. **Éxito**: se cierra el sheet y sale un toast "Agendado: Carlos · mar 4:00 p. m. · **Deshacer**". Deshacer → `rpc("set_appointment_status", { p_id, p_status: "CANCELLED" })`. Se invalidan `agenda`, `appointments` y `earnings`.
5. **Error**:
   - `intent: UNKNOWN` → "No entendí. Intenta de nuevo" + botón "Hablar otra vez".
   - 503 `VOICE_UNAVAILABLE` o error de red → "La voz no está disponible ahora" + botón "Agendar a mano" (abre `NewAppointmentSheet`).
   - `SLOT_TAKEN` al confirmar → vuelve al borrador marcando el conflicto y recarga las alternativas.

### Accesibilidad y uso real
- Botones de 48 px o más, textos grandes. El barbero lo usa con las manos ocupadas y a veces con guantes o mojadas.
- La tarjeta tiene que leerse en 2 segundos: lo importante (nombre, hora) va en negrita y grande.

## Edge Function `supabase/functions/voice-interpret/`

```
voice-interpret/
  index.ts             ← Deno.serve: valida el body, crea el cliente Supabase con el JWT del usuario, orquesta
  parser.ts            ← parseIntent(): llamada a Claude con tool use → ParsedIntent
  postprocess.ts       ← buildDraft(): matching de clientes, starts_at, check, alternativas (puro: recibe datos, no consulta)
  postprocess.test.ts  ← deno test
```

### Flujo de `index.ts`
1. CORS (`OPTIONS`) y validación: `transcript` string de 1–500 caracteres, si no 400.
2. `createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { Authorization: req.headers.get('Authorization') } } })`. Así **todas las consultas pasan por RLS** como el barbero. Nunca usar `service_role` aquí.
3. En paralelo: `barbers` (timezone, slot_interval_min), `services` activos y `working_hours`.
4. `parseIntent(transcript, context)` → `ParsedIntent`.
5. Si `intent = UNKNOWN` → responde `{ intent, draft: null, check: null, missing: [], confidence }`.
6. Si hay `client_name` → `rpc('search_clients', { p_query: client_name })` (máximo 5 resultados).
7. Si hay servicio, fecha y hora → `starts_at` con la zona del barbero → `rpc('available_slots', { p_service_id, p_date })`. Con eso: `is_available` = el `starts_at` está en la lista. Si no está, se calcula el `conflict` (consulta las citas y los time-off de ese rango, o fuera de horario o en el pasado) y `alternatives` = 3 slots más cercanos.
8. `buildDraft(...)` arma la respuesta del contrato (`04-contrato-datos.md` §8).
9. Cualquier error de Claude, timeout o falta de `ANTHROPIC_API_KEY` → **503** `{ code: 'VOICE_UNAVAILABLE' }`.

### `parser.ts` (Claude)
- SDK oficial: `import Anthropic from 'npm:@anthropic-ai/sdk'`. Modelo desde `VOICE_MODEL` (default `claude-haiku-5-5`). `max_tokens: 300`, `temperature: 0`, timeout de 8 s (`AbortController`).
- **Tool use forzado** para obtener JSON válido siempre: herramienta `create_appointment_draft` con este JSON Schema y `tool_choice: { type: 'tool', name: 'create_appointment_draft' }`:
  ```ts
  type ParsedIntent = {
    intent: 'CREATE_APPOINTMENT' | 'UNKNOWN';
    client_name: string | null;
    service_id: string | null;   // enum: ids de los servicios activos + null
    date: string | null;         // YYYY-MM-DD en la zona del barbero
    time: string | null;         // HH:mm 24h
    notes: string | null;
    confidence: 'high' | 'low';
  };
  ```
- Contexto que va en el system prompt: fecha y hora actuales en la zona del barbero, nombre del día, zona, servicios activos `[{ id, name }]` y un resumen del horario. **No** se mandan los clientes ni teléfonos.
- Reglas del system prompt (en español):
  - Eres el asistente de agenda de una barbería en Colombia. Extrae los datos de la frase del barbero.
  - Resuelve "hoy", "mañana", "pasado mañana" y días de la semana (el próximo; si es hoy y la hora no ha pasado, hoy).
  - Horas sin a. m./p. m.: de 8 a 11 → mañana; de 12 a 7 → tarde (4 → 16:00). "y media" = :30, "y cuarto" = :15, "mediodía" = 12:00.
  - Escoge el servicio por significado ("pelada", "motilada" o "corte" → Corte; "barba y corte" → Corte + barba). Si no se dice, `null` (o el único servicio si solo hay uno).
  - `client_name` tal como se dijo, sin inventar apellidos.
  - Si la frase no es para agendar → `intent = UNKNOWN`. Si algo es ambiguo → `confidence = low`.
- Valida la salida: fecha válida, hora `HH:mm`, `service_id` dentro de la lista. Si algo no cuadra, ese campo va en `null` y `confidence: low`.

### Tests (`postprocess.test.ts`, `deno test`, sin llamar a Claude)
| Caso | Esperado |
|---|---|
| Todo presente y el slot en la lista de disponibles | `is_available = true`, `missing = []` |
| Slot ocupado por una cita | `is_available = false`, `conflict.type = 'appointment'` con el nombre del cliente, 3 alternativas ordenadas por cercanía |
| 2 clientes "Carlos" | `client_matches.length = 2` |
| Sin servicio | `missing` incluye `service`, `starts_at = null`, `check = null` |
| `intent = UNKNOWN` | `draft = null` |
| "4:00" en Bogotá | `starts_at` = 21:00Z |

### Secretos
- Local: `supabase/functions/.env` (en `.gitignore`) con `ANTHROPIC_API_KEY=...` y `VOICE_MODEL=claude-haiku-5-5`. Correr con `supabase functions serve --env-file supabase/functions/.env`.
- Producción: `supabase secrets set ANTHROPIC_API_KEY=... VOICE_MODEL=claude-haiku-5-5`.
- Sin API key la app funciona igual: la voz responde 503 y el front cae al formulario manual.
- **No se guarda ni se loguea la transcripción** (lleva nombres de clientes). Log solo `{ intent, confidence, ms }`.

## Costos y privacidad
- La transcripción en el navegador es gratis (la hace el motor de voz del navegador o del sistema).
- La interpretación es una llamada corta a Haiku por frase (unos cientos de tokens), así que el costo por frase es muy bajo. Revisar los precios actuales en la consola de Anthropic y poner un límite de gasto mensual allá.
- Al proveedor de IA solo va la frase dicha (nombre de pila del cliente, servicio, hora). No va el teléfono ni la lista de clientes.

## Fase 2 (no ahora)
- Más intenciones por voz: "cancela la de Juan", "¿qué tengo mañana?", "bloquea de 3 a 5".
- Transcripción en el servidor (Whisper o similar) si la Web Speech API falla mucho con el ruido.
