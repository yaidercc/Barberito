import type { AgendaDay, AgendaItem } from '@/features/agenda/lib/agenda-types';
import { daysToRange, isoWeekday, type DateKey } from '@/shared/lib/dates';
import { minutesBetween, type Range } from '@/shared/lib/intervals';

/** Con esta altura, una cita de 20 minutos mide 24 px y todavía se puede tocar. */
export const HOUR_HEIGHT = 72;

const MINUTES_IN_DAY = 24 * 60;
/** Horas que se ven si ningún día de la semana tiene horario ni citas. */
const DEFAULT_HOURS = { first: 9, last: 18 };

export interface Box {
  top: number;
  height: number;
}

export interface WeekColumn {
  date: DateKey;
  /** Franjas del horario laboral. Lo demás se ve más oscuro. */
  working: Box[];
  blocks: (Box & { item: AgendaItem })[];
  /** Altura de la hora actual. Solo en la columna de hoy. */
  nowTop: number | null;
}

export interface WeekLayout {
  hours: number[];
  height: number;
  columns: WeekColumn[];
}

/** Convierte una semana en columnas con posiciones en píxeles. */
export function layoutWeek(days: AgendaDay[], timezone: string, now: Date): WeekLayout {
  // El domingo solo ocupa espacio si hay algo que mostrar.
  const visible = days
    .filter((day) => isoWeekday(day.date) !== 7 || day.items.length > 0)
    .map((day) => ({ day, bounds: daysToRange(day.date, day.date, timezone) }));

  const minuteOf = (date: Date, bounds: Range) =>
    Math.min(minutesBetween({ start: bounds.start, end: date }), MINUTES_IN_DAY);

  const edges = visible.flatMap(({ day, bounds }) =>
    [...day.workingBlocks, ...day.items].map(({ start, end }) => ({
      start: minuteOf(start, bounds),
      end: minuteOf(end, bounds),
    })),
  );
  const first = edges.length
    ? Math.floor(Math.min(...edges.map((edge) => edge.start)) / 60)
    : DEFAULT_HOURS.first;
  const last = edges.length
    ? Math.ceil(Math.max(...edges.map((edge) => edge.end)) / 60)
    : DEFAULT_HOURS.last;

  const toTop = (minute: number) => ((minute - first * 60) / 60) * HOUR_HEIGHT;
  const height = (last - first) * HOUR_HEIGHT;

  return {
    hours: Array.from({ length: last - first }, (_, index) => first + index),
    height,
    columns: visible.map(({ day, bounds }) => {
      const toBox = ({ start, end }: Range): Box => {
        const top = toTop(minuteOf(start, bounds));
        return { top, height: toTop(minuteOf(end, bounds)) - top };
      };
      const isToday = now >= bounds.start && now < bounds.end;
      const nowTop = toTop(minuteOf(now, bounds));
      return {
        date: day.date,
        working: day.workingBlocks.map(toBox),
        blocks: day.items.map((item) => ({ ...toBox(item), item })),
        nowTop: isToday && nowTop >= 0 && nowTop <= height ? nowTop : null,
      };
    }),
  };
}

/** La hora que corresponde a un toque dentro de un hueco, redondeada al intervalo de agenda. */
export function timeAtOffset(range: Range, offsetY: number, intervalMinutes: number): Date {
  const intervalMs = intervalMinutes * 60_000;
  const touched = range.start.getTime() + (offsetY / HOUR_HEIGHT) * 3_600_000;
  const rounded = Math.floor(touched / intervalMs) * intervalMs;
  return new Date(Math.max(rounded, range.start.getTime()));
}
