import { addDays, daysToRange, toDateKey, toTimeInput, zonedToDate } from '@/shared/lib/dates';
import { getPeriod, type Period, type PeriodView } from '@/shared/lib/period';

export function isOngoing({ from, to }: Period, now: Date, timezone: string): boolean {
  const today = toDateKey(now, timezone);
  return today >= from && today <= to;
}

/**
 * Hasta qué momento contar el periodo anterior. Si el que se ve va en curso, hasta la misma altura:
 * comparar medio martes con una semana completa siempre diría que va perdiendo.
 */
export function comparableEnd(view: PeriodView, period: Period, now: Date, timezone: string): Date {
  const previous = getPeriod(view, period.previous);
  const { end } = daysToRange(previous.from, previous.to, timezone);
  if (!isOngoing(period, now, timezone)) return end;

  const today = toDateKey(now, timezone);
  const sameDay =
    view === 'mes'
      ? previous.from.slice(0, 8) + today.slice(8)
      : addDays(today, view === 'dia' ? -1 : -7);
  // El mes pasado puede no tener ese día: el 31 de marzo se compara con todo febrero.
  if (sameDay > previous.to) return end;
  return zonedToDate(sameDay, toTimeInput(now, timezone), timezone);
}

/** Cuánto cambió, en porcentaje entero. null si antes no hubo ganancias: no hay con qué comparar. */
export function changePercent(current: number, previous: number): number | null {
  return previous === 0 ? null : Math.round(((current - previous) / previous) * 100);
}
