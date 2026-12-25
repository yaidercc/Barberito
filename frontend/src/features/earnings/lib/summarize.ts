import { eachDay, startOfWeek, toDateKey, type DateKey } from '@/shared/lib/dates';
import type { Tables } from '@/shared/types/database';

/** Lo único que se necesita de una cita para las cuentas. */
export type EarningsRow = Pick<Tables<'appointments'>, 'starts_at' | 'price' | 'status'>;

export interface DayTotal {
  date: DateKey;
  total: number;
}

export interface WeekTotal {
  from: DateKey;
  to: DateKey;
  total: number;
}

export interface EarningsSummary {
  total: number;
  services: number;
  /** null si no hay servicios. */
  averageTicket: number | null;
  noShows: number;
  /** Si hay empate, el primero. null si no se ganó nada. */
  bestDay: DayTotal | null;
  /** Todos los días del periodo, incluidos los que van en 0. */
  days: DayTotal[];
}

interface SummarizeInput {
  from: DateKey;
  to: DateKey;
  timezone: string;
}

/** Resume las citas de un periodo. Solo suman las DONE, cada una en su día del barbero. */
export function summarize(
  rows: EarningsRow[],
  { from, to, timezone }: SummarizeInput,
): EarningsSummary {
  const done = rows.filter((row) => row.status === 'DONE');
  const total = sumPrices(done);

  const byDay = new Map<DateKey, number>();
  for (const { starts_at, price } of done) {
    const date = toDateKey(new Date(starts_at), timezone);
    byDay.set(date, (byDay.get(date) ?? 0) + price);
  }
  const days = eachDay(from, to).map((date) => ({ date, total: byDay.get(date) ?? 0 }));

  return {
    total,
    services: done.length,
    averageTicket: done.length > 0 ? Math.round(total / done.length) : null,
    noShows: rows.filter((row) => row.status === 'NO_SHOW').length,
    bestDay: findHighest(days),
    days,
  };
}

/** Lo ganado antes de un momento. */
export function totalBefore(rows: EarningsRow[], end: Date): number {
  return sumPrices(rows.filter((row) => row.status === 'DONE' && new Date(row.starts_at) < end));
}

/** Junta los días por semana, de lunes a domingo. La primera y la última pueden ir incompletas. */
export function groupByWeek(days: DayTotal[]): WeekTotal[] {
  const weeks: WeekTotal[] = [];
  for (const { date, total } of days) {
    const current = weeks.at(-1);
    if (current && startOfWeek(current.from) === startOfWeek(date)) {
      current.to = date;
      current.total += total;
    } else {
      weeks.push({ from: date, to: date, total });
    }
  }
  return weeks;
}

/** El de mayor valor; el primero si empatan. null si todos van en 0. */
export function findHighest<T extends { total: number }>(items: T[]): T | null {
  return items.reduce<T | null>(
    (best, item) => (item.total > (best?.total ?? 0) ? item : best),
    null,
  );
}

const sumPrices = (rows: EarningsRow[]) => rows.reduce((total, { price }) => total + price, 0);
