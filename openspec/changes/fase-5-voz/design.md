## Context

La fase 4 dejó listas las piezas que la voz necesita: `buildAgenda`, `useAgenda`, `useSlots`, `useServices`, `ClientPicker`, `SlotPicker`, `AppointmentFormSheet`, `Sheet` y el aviso con acción. `create_appointment` ya acepta el origen `VOICE`. Falta la Edge Function, y hoy `edge_runtime` está apagado en `supabase/config.toml`.

Revisado antes de diseñar:

| Punto | Resultado | Fuente |
|---|---|---|
| Cupo de `gpt-oss-120b` | 100 solicitudes al día y 8.000 tokens por minuto, confirmado con la cuenta de Yaider. La página dice además 10 solicitudes por minuto | [Groq](https://console.groq.com/docs/rate-limits) |
| Qué guarda Groq | Por defecto, nada de las frases. Puede registrarlas hasta 30 días si hay fallas o sospecha de abuso, y se puede desactivar. No dice si entrena con ellas | [Groq](https://console.groq.com/docs/your-data) |
| JSON garantizado | `gpt-oss-120b` lo soporta en modo estricto, con todos los campos obligatorios y `null` para lo que falte | [Groq](https://console.groq.com/docs/structured-outputs) |
| Celular del barbero | Android: el reconocimiento de voz de Chrome sirve | Yaider |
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
Micrófono (navegador) → texto → voice-interpret → IA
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
| 503 | `VOICE_UNAVAILABLE` | Sin clave, o la IA falla, tarda, responde incompleto o se acabó el cupo |

Los errores van como `{ code, message }`, con el texto en español, igual que los de SQL.

**Sesión:** la función comprueba el usuario con Supabase Auth antes de llamar a la IA. No basta con la revisión automática de la plataforma: la clave pública de la app también es un JWT y podría pasarla, y cualquiera gastaría el cupo. Las consultas usan la sesión del barbero, así que RLS aplica. Nunca se usa `service_role`.

### 3. Archivos

```
supabase/functions/
  .env.example
  voice-interpret/
    deno.json         dependencias con versión fija
    index.ts          Deno.serve: conecta las piezas reales
    handler.ts        CORS, validación, sesión, errores y registro
    interpret.ts      llamada a Groq
    prompt.ts         instrucciones y calendario
    draft.ts          revisa y completa lo que respondió la IA (puro)
    *.test.ts
    phrases.eval.ts   frases de prueba contra Groq real, se corre a mano

frontend/src/features/voice/
  api/          voice.api.ts
  hooks/        useSpeechRecognition, useInterpretVoice, useVoiceDraft
  lib/          check-slot.ts, match-clients.ts, voice-types.ts
  components/   VoiceButton, VoiceSheet, ListeningStep, TextStep, DraftCard, SlotStatus
```

### 4. Llamada a la IA

**Groq, con su plan gratis**, y el modelo `openai/gpt-oss-120b`, configurable con `VOICE_MODEL`. Es decisión de Yaider: no invertir dinero propio en esto.

| Opción | Por qué no |
|---|---|
| Claude Haiku 5.5 (el del plan) | Es de pago, aunque se estimaba en menos de un dólar al mes |
| Gemini gratis | Usa las frases para mejorar sus productos, las pueden leer personas y pide no enviar datos personales. Las frases llevan nombres |
| Reglas sin IA | La gente lo dice de mil formas; se vuelve inmanejable |

- `POST https://api.groq.com/openai/v1/chat/completions` con `fetch`: es una sola llamada y no justifica una librería.
- **Salida estructurada estricta** (`response_format` con `strict: true`): la API garantiza un JSON con la forma pedida. Reemplaza la "herramienta forzada" del plan. La forma se vuelve a revisar con `zod`.
- `temperature: 0`, `reasoning_effort: 'low'`, `include_reasoning: false` y `max_completion_tokens: 1024`.
- Límite de 8 segundos, sin reintento automático: gastaría cupo, y el barbero puede reintentar con un toque.
- Si `finish_reason` no es `stop`, la respuesta no se usa.
- Solo `interpret.ts` conoce a Groq. Cambiar de proveedor es cambiar ese archivo y la clave.

**Instrucciones:** van en español, con las reglas de horas, servicios y nombres. Dos cuidados:

- **Fechas:** se envía un calendario de los próximos 14 días ("viernes = 2026-11-20"). El modelo busca en una lista en vez de sacar cuentas, que es donde más fallan los modelos pequeños.
- **Servicios:** se envían numerados (1, 2, 3) y la función los convierte a su id. Copiar un UUID gasta tokens y se presta a errores. Así la forma del JSON tampoco cambia.

**Después de la IA**, `draft.ts` aplica reglas fijas:

1. Fecha u hora que no existe, fecha pasada o a más de un año, y servicio fuera de la lista → faltante, y `confidence: 'low'`.
2. Hora sin día → hoy, si todavía no ha pasado.
3. Un solo servicio activo y ninguno dicho → ese.
4. Mañana o tarde: lo deciden las palabras de la frase ("de la tarde", "p. m.", "en una hora"). Si no se dijo, de 8 a 11 es en la mañana y de 12 a 7, desde el mediodía. Si es para hoy y las 8 o las 9 de la mañana ya pasaron, es de la noche. Las 10 y las 11 no: a esa hora de la noche no se trabaja.
5. "El miércoles a las 10", dicho un miércoles a las 2 p. m. → el de la próxima semana.

Las reglas 4 y 5 empezaron como instrucciones para la IA. En la primera prueba dio 19 de 25, con 4 horas o fechas equivocadas y confianza alta: confundía "mañana a las 4" con "las 4 de la mañana". Con las reglas en código dio 30 de 30, y ninguna equivocada.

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
| `network` | No se pudo conectar para reconocer la voz (sin internet, o un navegador que lo bloquea, como Brave): abrir en Chrome o escribir |
| `no-speech` u 8 segundos sin palabras | "No te oí", con "Hablar otra vez" y "Escribir" |

### 8. Panel y botón

`VoiceSheet` pasa por escuchar o escribir → interpretar → tarjeta. Cerrar el panel cancela lo que esté en curso.

El botón va donde lo pone el mockup: abajo a la derecha, 64 px, sobre la barra. Dos ajustes para que no estorbe:

- Más espacio al final de las pantallas, para poder usar el ✓ de la última cita.
- El aviso deja libre el lado derecho, para no quedar encima del micrófono.

**Editar** abre `AppointmentFormSheet` con los datos ya puestos y conserva el origen `VOICE`. "Agendar a mano" lo abre con lo que se tenga; si no hay nada, es un formulario vacío con origen `PANEL`.

**Deshacer** usa `set_appointment_status` con `CANCELLED`, como en la fase 4. Si se creó un cliente nuevo, queda guardado.

### 9. Tests

- **Función (`deno test`), sin llamar a la IA:** `draft.ts`, el calendario del prompt y el `handler` con piezas falsas, incluidos sesión, errores, tiempo límite y que el registro no lleve la frase.
- **Front (Vitest):** `check-slot`, `match-clients`, el micrófono con una API falsa y todos los estados del panel.
- **Frases reales (`phrases.eval.ts`):** 30 frases, con las del spec, contra Groq. No corre con los demás tests porque necesita la clave y gasta casi un tercio del cupo diario. Meta: al menos 9 de cada 10 bien, y que ninguna fecha u hora equivocada salga con confianza alta.
- **Navegador, a 390 px:** recorrido completo con la función local y un reconocimiento de voz simulado.
- **A mano:** hablarle de verdad, en Chrome y en el celular del barbero. No lo puedo probar yo.

### 10. Diferencias con la documentación de partida

Para que Yaider las apruebe o las cambie:

1. **La función solo interpreta**; clientes, disponibilidad y alternativas se resuelven en el front (decisión 1). Cambia el contrato de la respuesta.
2. **Groq gratis en vez de Claude**, con salida estructurada en lugar de herramienta forzada. Aprobado por Yaider. Cambia la clave en `CLAUDE.md`.
3. **La hora se revisa contra la agenda**, no contra la lista de `available_slots`.
4. **Fuera de horario se puede "Agendar igual"**, como en el formulario. El plan lo dejaba bloqueado.
5. **Clientes por comienzo de palabra**, y sugerencias si el apellido se oyó mal.
6. **Hora sin día significa hoy**, si no ha pasado.
7. **`deno` como dependencia de desarrollo** en la raíz, para no instalarlo aparte. Descarga un ejecutable grande.

## Risks / Trade-offs

- [**El plan gratis puede cambiar, agotarse o desaparecer sin aviso**] → La app sigue funcionando y ofrece agendar a mano. El proveedor se cambia en un solo archivo.
- [No se sabe qué tan bien entiende el español hablado de una barbería] → Se mide con las frases reales (tarea 1.5) antes de construir las pantallas. Si no llega a la meta, se le muestra a Yaider para decidir.
- [En iPhone, con la app instalada, el micrófono no funcionaría] → El barbero usa Android. Si cambia de celular, queda el campo de texto con el dictado del teclado.
- [El ruido de las máquinas daña el reconocimiento] → Botón "Listo", texto en vivo y nada se agenda sin confirmar. Se mide con el barbero; si falla mucho, se evalúa la transcripción en servidor.
- [Terceros reciben datos: el navegador puede enviar el audio a su fabricante, y Groq recibe la frase con el nombre] → No van teléfonos ni la lista de clientes. Se activa en Groq la opción de no retener datos. Conviene contárselo al barbero.
- [La regla de hora libre existe en SQL y en el front] → La del front es solo una vista previa, y la de SQL siempre decide.
- [Alguien podría gastar el cupo] → La función exige sesión, y la cuenta de Groq queda en el plan gratis, sin tarjeta.
- [Un contenedor más en local] → La imagen ya está descargada y se puede volver a apagar en `config.toml`.
