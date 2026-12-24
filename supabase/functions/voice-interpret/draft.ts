import { z } from 'zod';

/** Lo que responde la IA. El servicio es el número de la lista que se le envió. */
export const ModelAnswer = z.object({
  intent: z.enum(['CREATE_APPOINTMENT', 'UNKNOWN']),
  client_name: z.string().nullable(),
  service: z.number().int().nullable(),
  date: z.string().nullable(),
  /** El día se dijo por su nombre: "el miércoles". */
  is_weekday: z.boolean(),
  /** La hora como se dijo: "a las 5" es 05:00. toClock decide si es de la mañana o de la tarde. */
  time: z.string().nullable(),
  notes: z.string().nullable(),
  confidence: z.enum(['high', 'low']),
});
export type ModelAnswer = z.infer<typeof ModelAnswer>;

export interface Service {
  id: string;
  name: string;
}

/** Lo que hay que saber del barbero para entender una frase. */
export interface PhraseContext {
  now: Date;
  timezone: string;
  services: Service[];
}

export interface Draft {
  client_name: string | null;
  service_id: string | null;
  /** YYYY-MM-DD en la zona del barbero. */
  date: string | null;
  /** HH:mm */
  time: string | null;
  notes: string | null;
}

/** Respuesta de la función. */
export type Interpretation =
  | { intent: 'UNKNOWN' }
  | { intent: 'CREATE_APPOINTMENT'; draft: Draft; confidence: 'high' | 'low' };

const DAY_MS = 86_400_000;
const MAX_DAYS_AHEAD = 365;
const MAX_NAME = 100;
const MAX_NOTES = 300;

/** Fecha y hora en la zona del barbero: { date: "2026-11-18", time: "14:00" }. */
export function toLocal(moment: Date, timezone: string): { date: string; time: string } {
  // El formato sueco es "2026-11-18 14:00".
  const [date, time] = new Intl.DateTimeFormat('sv-SE', {
    timeZone: timezone,
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(moment).split(' ');
  return { date, time };
}

export function addDays(date: string, amount: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + amount * DAY_MS).toISOString().slice(0, 10);
}

/**
 * Convierte la respuesta de la IA en un borrador. No se confía en ella: lo que no existe o no tiene
 * sentido queda como faltante (null), para que lo complete el barbero.
 */
export function toInterpretation(
  answer: ModelAnswer,
  transcript: string,
  context: PhraseContext,
): Interpretation {
  if (answer.intent === 'UNKNOWN') return { intent: 'UNKNOWN' };

  const { services } = context;
  const today = toLocal(context.now, context.timezone);

  // Sin decir el día, o diciendo "hoy".
  const isForToday = answer.date === null || (answer.date === today.date && !answer.is_weekday);
  const time = isTime(answer.time)
    ? toClock(answer.time, transcript, isForToday ? today.time : null)
    : null;
  let date = isDate(answer.date) && isBookable(answer.date, today.date) ? answer.date : null;
  let serviceId = answer.service === null ? null : services[answer.service - 1]?.id ?? null;

  // Dijo algo que no sirve, y no simplemente que faltó decirlo.
  const discarded = (answer.time !== null && time === null) ||
    (answer.date !== null && date === null) ||
    (answer.service !== null && serviceId === null);

  // "El miércoles a las 10", dicho un miércoles a las 2 p. m., es el de la próxima semana.
  if (answer.is_weekday && date === today.date && time !== null && time <= today.time) {
    date = addDays(date, 7);
  }
  // "Carlos a las 4", sin decir el día, es hoy si todavía se puede.
  if (answer.date === null && time !== null && time > today.time) date = today.date;
  // Con un solo servicio no hay nada que escoger.
  if (serviceId === null && services.length === 1) serviceId = services[0].id;

  return {
    intent: 'CREATE_APPOINTMENT',
    draft: {
      client_name: clean(answer.client_name, MAX_NAME),
      service_id: serviceId,
      date,
      time,
      notes: clean(answer.notes, MAX_NOTES),
    },
    confidence: discarded ? 'low' : answer.confidence,
  };
}

const MORNING = /\b(de|en|por) la (mañana|madrugada)\b|\ba\.?\s?m\b/i;
const AFTERNOON = /\b(de|en|por) la tarde\b|\bp\.?\s?m\b/i;
const NIGHT = /\b(de|en|por) la noche\b/i;
/** "En una hora", "dentro de 20 minutos": la IA ya cuenta desde la hora actual. */
const FROM_NOW = /\b(en|dentro de) (\S+ ){1,2}(hora|minuto)s?\b/i;

/**
 * Pasa la hora dicha a 24 horas. Se decide con las palabras de la frase y no con la IA, que confunde
 * "mañana a las 4" con "las 4 de la mañana". Si no se dijo la parte del día, se usa el horario de una
 * barbería: de 8 a 11 es en la mañana y de 12 a 7, desde el mediodía.
 * `now` es la hora actual si la cita es para hoy: las 8 o las 9 que ya pasaron son de la noche.
 */
function toClock(time: string, transcript: string, now: string | null): string | null {
  const hour = Number(time.slice(0, 2));
  if (hour === 0 || hour > 12 || FROM_NOW.test(transcript) || MORNING.test(transcript)) return time;
  const afternoon = `${hour % 12 + 12}${time.slice(2)}`;
  // Las 12 de la noche son de otro día: que lo decida el barbero.
  if (NIGHT.test(transcript)) return hour === 12 ? null : afternoon;
  if (AFTERNOON.test(transcript) || hour <= 7) return afternoon;
  const isTonight = now !== null && hour <= 9 && time <= now && afternoon > now;
  return isTonight ? afternoon : time;
}

function clean(text: string | null, maxLength: number): string | null {
  return text?.trim().slice(0, maxLength) || null;
}

function isTime(value: string | null): value is string {
  return value !== null && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function isDate(value: string | null): value is string {
  if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  // "2026-02-30" se convertiría en el 2 de marzo.
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

function isBookable(date: string, today: string): boolean {
  return date >= today && date <= addDays(today, MAX_DAYS_AHEAD);
}
