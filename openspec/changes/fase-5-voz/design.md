## Context

La fase 4 dejó listas las piezas que la voz necesita: `buildAgenda`, `useAgenda`, `useSlots`, `useServices`, `ClientPicker`, `SlotPicker`, `AppointmentFormSheet`, `Sheet` y el aviso con acción. `create_appointment` ya acepta el origen `VOICE`. Falta la Edge Function, y hoy `edge_runtime` está apagado en `supabase/config.toml`.

Revisado antes de diseñar:

| Punto | Resultado | Fuente |
|---|---|---|
| `temperature: 0` del plan | Haiku 5.5 responde error 400 | Referencia de la API de Claude |
| `max_tokens: 300` del plan | Haiku 5.5 razona antes de responder y eso cuenta en el límite: la respuesta podría cortarse | Referencia de la API de Claude |
| Precio de Haiku 5.5 | US$0,10 por millón de tokens de entrada y US$0,50 de salida | Referencia del 10 dic 2026 |
| Voz en una app instalada en iPhone | WebKit dice que no está disponible, y no encontré un arreglo confirmado. La función existe, pero falla al usarla | [WebKit 225298](https://bugs.webkit.org/show_bug.cgi?id=225298), [239816](https://bugs.webkit.org/show_bug.cgi?id=239816) |
| Audio del reconocimiento | En algunos navegadores se envía a un servidor del fabricante | [MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) |

## Goals / Non-Goals

**Goals:**
- Que la IA solo traduzca una frase a datos. Todo lo demás son reglas fijas, con tests.
- Que la función sea pequeña, para que Yaider la pase a su backend sin esfuerzo.

**Non-Goals:**
- Conversar con la app o hacer varias preguntas seguidas.
- Guardar frases para mejorar el reconocimiento.

## Decisions

### 1. Quién hace qué

```
Micrófono (navegador) → texto → voice-interpret → Claude
                                      ↓
                 { client_name, service_id, date, time, notes }
                                      ↓
Front: busca al cliente y revisa la hora con la agenda → tarjeta → create_appointment
```

La función **solo interpreta**. El plan le pedía además buscar clientes, revisar la hora y calcular alternativas. Lo hago en el front porque la tarjeta tiene que recalcular todo eso cada vez que el barbero cambia el servicio, el día o la hora. Hacerlo en los dos lados sería tener la misma regla dos veces, y el front ya tiene las piezas.

### 2. Contrato de `voice-interpret`

`POST { "transcript": "..." }`, de 1 a 500 caracteres.

```ts
type Interpretation =
  | { intent: 'UNKNOWN' }
  | {
      intent: 'CREATE_APPOINTMENT';
      draft: {
        client_name: string | null;
        service_id: string | null;
        date: string | null;   // YYYY-MM-DD en la zona del barbero
        time: string | null;   // HH:mm
        notes: string | null;
      };
      confidence: 'high' | 'low';
    };
```

| HTTP | Código | Cuándo |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Texto vacío, muy largo o con otro formato |
| 401 | `UNAUTHORIZED` | Sin sesión de barbero |
| 503 | `VOICE_UNAVAILABLE` | Sin clave, o Claude falla, tarda o responde incompleto |

Los errores van como `{ code, message }`, con el texto en español, igual que los de SQL.

**Sesión:** la función comprueba el usuario con Supabase Auth antes de llamar a Claude. No basta con la revisión automática de la plataforma: la clave pública de la app también es un JWT y podría pasarla, y cualquiera gastaría el saldo. Las consultas usan la sesión del barbero, así que RLS aplica. Nunca se usa `service_role`.

### 3. Archivos

```
supabase/functions/
  .env.example
  voice-interpret/
    deno.json         dependencias con versión fija
    index.ts          Deno.serve: conecta las piezas reales
    handler.ts        CORS, validación, sesión, errores y registro
    interpret.ts      llamada a Claude
    prompt.ts         instrucciones y calendario
    draft.ts          revisa y completa lo que respondió Claude (puro)
    *.test.ts
    phrases.eval.ts   frases de prueba contra Claude real, se corre a mano

frontend/src/features/voice/
  api/          voice.api.ts
  hooks/        useSpeechRecognition, useInterpretVoice, useVoiceDraft
  lib/          check-slot.ts, match-clients.ts, voice-types.ts
  components/   VoiceButton, VoiceSheet, ListeningStep, TextStep, DraftCard, SlotStatus
```

### 4. Llamada a Claude

- SDK oficial y modelo `claude-haiku-5-5`, configurable con `VOICE_MODEL`. Es el del plan: rápido y barato, y la tarea es corta.
- **Salida estructurada** (`output_config.format`): la API garantiza un JSON con la forma pedida. Reemplaza la "herramienta forzada" del plan, que era un rodeo para lo mismo.
- `effort: 'low'`, `max_tokens: 1024` y sin `temperature`.
- Un solo límite de 8 segundos que incluye un reintento. Con lo demás, queda por debajo de los 10 del spec.
- Si `stop_reason` no es `end_turn`, la respuesta no se usa. Un rechazo (`refusal`) se trata como "No entendí".

**Instrucciones:** van en español, con las reglas de horas, servicios y nombres. Dos cuidados:

- **Fechas:** se envía un calendario de los próximos 14 días ("viernes = 2026-11-20"). El modelo busca en una lista en vez de sacar cuentas, que es donde más fallan los modelos pequeños.
- **Servicios:** se envían numerados (1, 2, 3) y la función los convierte a su id. Copiar un UUID gasta tokens y se presta a errores.

**Después de Claude**, `draft.ts` aplica reglas fijas:

1. Fecha u hora que no existe, fecha pasada o a más de un año, y servicio fuera de la lista → faltante, y `confidence: 'low'`.
2. Hora sin día → hoy, si todavía no ha pasado.
3. Un solo servicio activo y ninguno dicho → ese.

### 5. Reconocer al cliente

`search_clients` encuentra texto en cualquier parte del nombre: "Ana" encuentra a "Mariana". Para escoger solo, eso es peligroso. `match-clients.ts` exige que cada palabra dicha sea el comienzo de una palabra del nombre.

| Resultado | Tarjeta |
|---|---|
| 1 | Escogido, con "Cambiar" |
| 2 o más | Botones para escoger, más "Cliente nuevo" |
| 0, pero alguien tiene el mismo primer nombre | Los ofrece, más "Cliente nuevo". Cubre "Gomes" por "Gómez" sin duplicar clientes |
| 0 | "Cliente nuevo", con teléfono opcional |

"Cambiar" abre el `ClientPicker` de la fase 4. Se muestran máximo 5 botones.

### 6. Revisar la hora

`checkSlot(day, start, durationMin, now)` usa el día ya armado por `buildAgenda` y devuelve `free`, `past`, `timeOff`, `appointment` (con cuál) o `outsideHours`.

El plan decía que una hora está libre si aparece en `available_slots`. Pero esa lista va por intervalos: las 4:10 saldrían como ocupadas estando libres. `available_slots` se usa solo para las alternativas: las 3 más cercanas, en orden de hora.

Esto es una vista previa. **La decisión final sigue siendo de `create_appointment`**, que vuelve a revisar todo. Si rechaza, se recarga la agenda y la tarjeta muestra el motivo.

### 7. Escuchar

`useSpeechRecognition` encapsula la API del navegador: `es-CO`, resultados parciales y corte al detectar silencio. TypeScript no trae sus tipos, así que se declaran solo los que se usan.

Que la función exista no garantiza que sirva, así que manda el error:

| Error del navegador | Qué se muestra |
|---|---|
| `not-allowed` | Falta el permiso, y el campo de texto |
| `service-not-allowed`, `audio-capture`, `language-not-supported` | Campo de texto, con la opción de dictar desde el teclado |
| `network` | Sin conexión para reconocer la voz, y el campo de texto |
| `no-speech` u 8 segundos sin palabras | "No te oí", con "Hablar otra vez" y "Escribir" |

### 8. Panel y botón

`VoiceSheet` pasa por escuchar o escribir → interpretar → tarjeta. Cerrar el panel cancela lo que esté en curso.

El botón va donde lo pone el mockup: abajo a la derecha, 64 px, sobre la barra. Dos ajustes para que no estorbe:

- Más espacio al final de las pantallas, para poder usar el ✓ de la última cita.
- El aviso deja libre el lado derecho, para no quedar encima del micrófono.

**Editar** abre `AppointmentFormSheet` con los datos ya puestos y conserva el origen `VOICE`. "Agendar a mano" lo abre con lo que se tenga; si no hay nada, es un formulario vacío con origen `PANEL`.

**Deshacer** usa `set_appointment_status` con `CANCELLED`, como en la fase 4. Si se creó un cliente nuevo, queda guardado.

### 9. Tests

- **Función (`deno test`), sin llamar a Claude:** `draft.ts`, el calendario del prompt y el `handler` con piezas falsas, incluidos sesión, errores, tiempo límite y que el registro no lleve la frase.
- **Front (Vitest):** `check-slot`, `match-clients`, el micrófono con una API falsa y todos los estados del panel.
- **Frases reales (`phrases.eval.ts`):** unas 25 frases, con todas las del spec, contra Claude. No corre con los demás tests porque necesita la clave y cuesta (centavos). Meta: al menos 23 de 25 bien, y que ninguna fecha u hora equivocada salga con confianza alta.
- **Navegador, a 390 px:** recorrido completo con la función local y un reconocimiento de voz simulado.
- **A mano:** hablarle de verdad, en Chrome y en el celular del barbero. No lo puedo probar yo.

### 10. Diferencias con la documentación de partida

Para que Yaider las apruebe o las cambie:

1. **La función solo interpreta**; clientes, disponibilidad y alternativas se resuelven en el front (decisión 1). Cambia el contrato de la respuesta.
2. **Salida estructurada** en vez de herramienta forzada, sin `temperature` y con `max_tokens` de 1024.
3. **La hora se revisa contra la agenda**, no contra la lista de `available_slots`.
4. **Fuera de horario se puede "Agendar igual"**, como en el formulario. El plan lo dejaba bloqueado.
5. **Clientes por comienzo de palabra**, y sugerencias si el apellido se oyó mal.
6. **Hora sin día significa hoy**, si no ha pasado.
7. **`deno` como dependencia de desarrollo** en la raíz, para no instalarlo aparte. Descarga un ejecutable grande.

## Risks / Trade-offs

- [**En iPhone, con la app instalada, el micrófono de la app no funcionaría**] → Queda el campo de texto con el dictado del teclado, o usarla en Safari sin instalar. Hay que saber qué celular usa el barbero **antes de la fase 9**: con iPhone, puede convenir transcribir en un servidor.
- [El ruido de las máquinas daña el reconocimiento] → Botón "Listo", texto en vivo y nada se agenda sin confirmar. Se mide con el barbero; si falla mucho, se evalúa la transcripción en servidor.
- [Terceros reciben datos: el navegador puede enviar el audio a su fabricante, y Anthropic recibe la frase con el nombre] → No van teléfonos ni la lista de clientes. Conviene contárselo al barbero.
- [La regla de hora libre existe en SQL y en el front] → La del front es solo una vista previa, y la de SQL siempre decide.
- [Gasto inesperado si alguien usa la función sin parar] → Exige sesión, y hay que poner un límite de gasto mensual en la consola de Anthropic.
- [Un contenedor más en local] → La imagen ya está descargada y se puede volver a apagar en `config.toml`.
