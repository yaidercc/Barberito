import { addDays, type PhraseContext, toLocal } from './draft.ts';

/** Dos semanas completas, para que "en quince días" también esté en la lista. */
const CALENDAR_DAYS = 15;

/**
 * Instrucciones para la IA. Lo único que lleva del barbero es la fecha, la hora y los nombres de
 * sus servicios: nunca clientes, teléfonos ni citas.
 */
export function buildPrompt({ now, timezone, services }: PhraseContext): string {
  const today = toLocal(now, timezone);

  return `Eres el asistente de agenda de una barbería en Colombia. El barbero dicta una frase para agendar una cita y tú extraes los datos. La frase viene de un reconocimiento de voz: puede traer errores y no trae puntuación.

AHORA: ${weekday(today.date)} ${today.date}, ${today.time}.

CALENDARIO (busca aquí los días cercanos, no los calcules):
${buildCalendar(today.date)}

SERVICIOS:
${services.map(({ name }, index) => `${index + 1} = ${name}`).join('\n')}

REGLAS
- Nunca inventes. Lo que no se dijo va en null.
- intent: CREATE_APPOINTMENT si quiere agendar a alguien, aunque falten datos o solo diga un nombre y una hora. UNKNOWN si pide otra cosa (cancelar, mover, preguntar por la agenda) o si no tiene que ver.
- client_name: el nombre como se dijo, con mayúscula inicial y sin "don", "doña", "el" o "la". Incluye el apellido si lo dijo; no inventes uno.
- service: el número del servicio, por su significado. "Motilada", "motilar", "peluqueada" o "corte" es cortar el cabello. Si menciona cabello y barba, es el servicio que incluye los dos. "Agendar", "cita" o "turno" no dicen el servicio: null.
- date: YYYY-MM-DD.
  - Un día de la semana es el primero que aparezca en el calendario, aunque sea hoy.
  - "En ocho días" es dentro de 7 días y "en quince días" es dentro de 14.
  - Si dijo el día y el mes, como "el 5 de diciembre", escribe esa fecha aunque no esté en el calendario: la próxima que venga.
  - Si no dijo el día, null. No supongas que es hoy.
  - Si dijo un día que ya pasó, como "ayer", escribe esa fecha.
- is_weekday: true si dijo el nombre de un día de la semana.
- time: HH:mm, con la hora tal como la dijo. "A las 5" = 05:00, "a las 10" = 10:00. No la pases a la tarde, aunque lo sea.
  - "Y cuarto" = :15, "y media" = :30, "un cuarto para las 4" = 03:45, "mediodía" = 12:00.
  - "En una hora" o "en media hora" se cuenta desde AHORA, en 24 horas, y la fecha es hoy.
  - Si solo dijo "en la mañana" o "por la tarde", null.
- notes: solo un detalle extra que el barbero quiera recordar, como "quiere degradado bajo". No repitas los otros datos.
- confidence: low si algo se puede entender de varias formas o tuviste que adivinar. Que falte un dato no es motivo para low.`;
}

function buildCalendar(today: string): string {
  const names = ['hoy, ', 'mañana, ', 'pasado mañana, '];
  return Array.from({ length: CALENDAR_DAYS }, (_, index) => {
    const date = addDays(today, index);
    return `${names[index] ?? ''}${weekday(date)} = ${date}`;
  }).join('\n');
}

function weekday(date: string): string {
  return new Intl.DateTimeFormat('es-CO', { weekday: 'long', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`));
}
