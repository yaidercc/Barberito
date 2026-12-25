import { es } from 'date-fns/locale';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import type { Range } from './intervals';

/**
 * Los días se manejan como texto "YYYY-MM-DD" en la zona del barbero (DateKey). Un Date siempre es
 * un momento exacto. Así nunca se mezcla el día del celular con el del barbero.
 */
export type DateKey = string;

const DAY_MS = 86_400_000;

// --- De un día del barbero a un momento exacto, y al revés ---

export function toDateKey(date: Date, timeZone: string): DateKey {
  return formatInTimeZone(date, timeZone, 'yyyy-MM-dd');
}

/** Hora "HH:mm" para un campo de formulario. */
export function toTimeInput(date: Date, timeZone: string): string {
  return formatInTimeZone(date, timeZone, 'HH:mm');
}

/** Momento exacto de una hora local. Acepta "24:00", que Postgres usa para el fin del día. */
export function zonedToDate(day: DateKey, time: string, timeZone: string): Date {
  if (time.startsWith('24:')) return zonedToDate(addDays(day, 1), '00:00', timeZone);
  return fromZonedTime(`${day}T${time}`, timeZone);
}

/** Desde el inicio de `from` hasta el final de `to`, ambos incluidos. */
export function daysToRange(from: DateKey, to: DateKey, timeZone: string): Range {
  return { start: zonedToDate(from, '00:00', timeZone), end: zonedToDate(to, '24:00', timeZone) };
}

// --- Cuentas con días. Se hacen en UTC, donde todos los días duran 24 horas ---

const toUtc = (day: DateKey) => new Date(`${day}T00:00:00Z`);
const fromUtc = (date: Date): DateKey => date.toISOString().slice(0, 10);

export function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = toUtc(value);
  // "2026-02-30" se convertiría en el 2 de marzo.
  return !Number.isNaN(date.getTime()) && fromUtc(date) === value;
}

export function addDays(day: DateKey, amount: number): DateKey {
  return fromUtc(new Date(toUtc(day).getTime() + amount * DAY_MS));
}

/** Mueve meses y deja el primer día: sumar un mes al 31 no tiene un resultado claro. */
export function addMonths(day: DateKey, amount: number): DateKey {
  const date = toUtc(day);
  return fromUtc(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + amount, 1)));
}

/** Del lunes (1) al domingo (7), igual que en la base de datos. */
export function isoWeekday(day: DateKey): number {
  return toUtc(day).getUTCDay() || 7;
}

export function startOfWeek(day: DateKey): DateKey {
  return addDays(day, 1 - isoWeekday(day));
}

export function endOfMonth(day: DateKey): DateKey {
  return addDays(addMonths(day, 1), -1);
}

/** Todos los días de `from` a `to`, ambos incluidos. */
export function eachDay(from: DateKey, to: DateKey): DateKey[] {
  const days: DateKey[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}

// --- Textos en español ---

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Escribe un día sin pasar por la zona horaria del celular. */
const formatDay = (day: DateKey, pattern: string) =>
  formatInTimeZone(toUtc(day), 'UTC', pattern, { locale: es });

/** Para encabezados: "Martes, 22 de diciembre". */
export function formatLongDate(day: DateKey): string {
  return capitalize(formatDay(day, "EEEE, d 'de' MMMM"));
}

/** Para un mensaje: "Martes 22 de diciembre". */
export function formatFullDate(day: DateKey): string {
  return capitalize(formatDay(day, "EEEE d 'de' MMMM"));
}

/** Dentro de un texto: "mié 18 nov". */
export function formatShortDate(day: DateKey): string {
  return formatDay(day, 'EEE d MMM');
}

/** "16 – 22 nov", o "30 nov – 6 dic" si cambia el mes. */
export function formatDayRange(from: DateKey, to: DateKey): string {
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `${formatDay(from, sameMonth ? 'd' : 'd MMM')} – ${formatDay(to, 'd MMM')}`;
}

/** "Noviembre 2026" */
export function formatMonth(day: DateKey): string {
  return capitalize(formatDay(day, 'MMMM yyyy'));
}

/** "lun" */
export function formatWeekday(day: DateKey): string {
  return formatDay(day, 'EEE');
}

/** "4:00 p. m." */
export function formatTime(date: Date, timeZone: string): string {
  const meridiem = formatInTimeZone(date, timeZone, 'a') === 'AM' ? 'a. m.' : 'p. m.';
  return `${formatClock(date, timeZone)} ${meridiem}`;
}

/** "4:00", para cuando ya se sabe si es mañana o tarde. */
export function formatClock(date: Date, timeZone: string): string {
  return formatInTimeZone(date, timeZone, 'h:mm');
}

/** "3:30 – 5:00 p. m.", o "11:30 a. m. – 1:00 p. m." si cambia de mañana a tarde. */
export function formatTimeRange({ start, end }: Range, timeZone: string): string {
  const half = (date: Date) => formatInTimeZone(date, timeZone, 'yyyy-MM-dd a');
  const from = half(start) === half(end) ? formatClock : formatTime;
  return `${from(start, timeZone)} – ${formatTime(end, timeZone)}`;
}

/** "1 h 30 min", "1 h" o "45 min" */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours > 0 && `${hours} h`, (rest > 0 || hours === 0) && `${rest} min`]
    .filter(Boolean)
    .join(' ');
}
