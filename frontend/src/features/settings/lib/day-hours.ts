import type { WorkingHours } from '@/features/agenda/lib/agenda-types';
import { formatTimeRange, zonedToDate } from '@/shared/lib/dates';

/**
 * La base guarda bloques: 10:00–12:30 y 13:30–19:00. El barbero piensa en a qué hora abre, a qué
 * hora cierra y cuándo almuerza. Aquí se pasa de lo uno a lo otro.
 */

/** Horas "HH:mm", como las da un campo de hora. */
export interface TimeSpan {
  start: string;
  end: string;
}

export interface DayHours {
  open: string;
  /** "00:00" es el final del día: un campo de hora no puede escribir "24:00". */
  close: string;
  /** Casi siempre es uno, el almuerzo. */
  breaks: TimeSpan[];
}

/** Qué corregir. `breaks` tiene la misma posición que los descansos del día. */
export interface DayHoursErrors {
  open?: string;
  close?: string;
  breaks?: (string | undefined)[];
}

export const WEEKDAYS = [
  { weekday: 1, name: 'Lunes' },
  { weekday: 2, name: 'Martes' },
  { weekday: 3, name: 'Miércoles' },
  { weekday: 4, name: 'Jueves' },
  { weekday: 5, name: 'Viernes' },
  { weekday: 6, name: 'Sábado' },
  { weekday: 7, name: 'Domingo' },
];

/** Lo que se propone al abrir un día cerrado y al agregar almuerzo. */
export const DEFAULT_HOURS: DayHours = { open: '09:00', close: '18:00', breaks: [] };
export const DEFAULT_BREAK: TimeSpan = { start: '12:00', end: '13:00' };

const FIVE_MINUTES = 'Escribe la hora de 5 en 5 minutos';

/** "19:00:00" → "19:00", y "24:00:00" → "00:00". */
const toInput = (time: string) => (time.startsWith('24:') ? '00:00' : time.slice(0, 5));

const closingTime = (time: string) => (time === '00:00' ? '24:00' : time);

function minutesOf(time: string): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

const byStart = (a: TimeSpan, b: TimeSpan) => a.start.localeCompare(b.start);

/** Horario de un día a partir de sus bloques. null: está cerrado. */
export function toDayHours(week: WorkingHours[], weekday: number): DayHours | null {
  const blocks = week
    .filter((block) => block.weekday === weekday)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
  const [first] = blocks;
  const last = blocks.at(-1);
  if (!first || !last) return null;

  const breaks = blocks.slice(1).flatMap((block, index) => {
    const start = toInput(blocks[index]!.end_time);
    const end = toInput(block.start_time);
    // Dos bloques que se tocan son uno solo.
    return start === end ? [] : [{ start, end }];
  });
  return { open: toInput(first.start_time), close: toInput(last.end_time), breaks };
}

/** Bloques de un día que ya pasó por validateDayHours. */
export function toBlocks(weekday: number, { open, close, breaks }: DayHours): WorkingHours[] {
  const sorted = [...breaks].sort(byStart);
  const starts = [open, ...sorted.map(({ end }) => end)];
  const ends = [...sorted.map(({ start }) => start), closingTime(close)];
  return starts.map((start_time, index) => ({ weekday, start_time, end_time: ends[index]! }));
}

/** La semana completa, con los días escogidos cambiados. Con null quedan cerrados. */
export function replaceDays(
  week: WorkingHours[],
  weekdays: number[],
  hours: DayHours | null,
): WorkingHours[] {
  const others = week.filter(({ weekday }) => !weekdays.includes(weekday));
  return [...others, ...(hours ? weekdays.flatMap((weekday) => toBlocks(weekday, hours)) : [])];
}

/** Devuelve null si el horario está bien. */
export function validateDayHours({ open, close, breaks }: DayHours): DayHoursErrors | null {
  const openError = checkTime(open);
  const closeError =
    checkTime(close) ??
    (open && minutesOf(closingTime(close)) <= minutesOf(open)
      ? 'Debe cerrar después de abrir, el mismo día'
      : undefined);
  if (openError || closeError) return { open: openError, close: closeError };

  const errors = breaks.map((current) => checkBreak(current, { open, close, breaks }));
  return errors.some(Boolean) ? { breaks: errors } : null;
}

function checkTime(time: string): string | undefined {
  if (!time) return 'Escribe la hora';
  return minutesOf(time) % 5 === 0 ? undefined : FIVE_MINUTES;
}

function checkBreak(current: TimeSpan, { open, close, breaks }: DayHours): string | undefined {
  if (!current.start || !current.end) return 'Escribe las dos horas';
  if (checkTime(current.start) ?? checkTime(current.end)) return FIVE_MINUTES;
  if (current.end <= current.start) return 'Debe terminar después de empezar';
  if (current.start <= open || current.end >= closingTime(close)) {
    return 'Debe quedar entre la hora de abrir y la de cerrar';
  }
  const overlaps = breaks.some(
    (other) => other !== current && other.start <= current.end && other.end >= current.start,
  );
  return overlaps ? 'Se cruza con otro descanso' : undefined;
}

/** "10:00 a. m. – 7:00 p. m." */
export function formatSpan({ start, end }: TimeSpan): string {
  // El día no importa: solo sirve para dar formato a las horas.
  const toDate = (time: string) => zonedToDate('2000-01-03', time, 'UTC');
  return formatTimeRange({ start: toDate(start), end: toDate(closingTime(end)) }, 'UTC');
}
