import {
  formatDayRange,
  formatLongDate,
  formatWeekday,
  isoWeekday,
  type DateKey,
} from '@/shared/lib/dates';
import { formatMoney, formatShortMoney } from '@/shared/lib/money';
import type { PeriodView } from '@/shared/lib/period';
import { findHighest, groupByWeek, type DayTotal } from '../lib/summarize';

interface Bar {
  from: DateKey;
  to: DateKey;
  total: number;
  /** Debajo de la barra. */
  label: string;
  /** Para lectores de pantalla. */
  name: string;
}

interface EarningsBarsProps {
  days: DayTotal[];
  view: Exclude<PeriodView, 'dia'>;
  today: DateKey;
}

/** Una barra por día en la semana, o por semana en el mes. Cada una lleva su valor escrito. */
export function EarningsBars({ days, view, today }: EarningsBarsProps) {
  const bars = view === 'semana' ? dayBars(days) : weekBars(days);
  const highest = findHighest(bars);

  return (
    <ol
      aria-label={view === 'semana' ? 'Ganancias por día' : 'Ganancias por semana'}
      className="flex gap-1.5 rounded-2xl bg-card px-3 py-4"
    >
      {bars.map((bar) => {
        const isCurrent = today >= bar.from && today <= bar.to;
        const color = bar === highest ? 'bg-gold' : isCurrent ? 'bg-red' : 'bg-faint';
        return (
          <li
            key={bar.from}
            aria-current={isCurrent ? 'date' : undefined}
            className="min-w-0 flex-1"
          >
            <span className="sr-only">{`${bar.name}: ${formatMoney(bar.total)}`}</span>
            <div aria-hidden="true" className="text-center text-xs whitespace-nowrap">
              <div className="flex h-40 flex-col items-center justify-end border-b border-line">
                {bar.total > 0 && highest && (
                  <>
                    <span className={isCurrent ? 'font-bold' : 'text-muted'}>
                      {formatShortMoney(bar.total)}
                    </span>
                    {/* 1.25rem son del valor, que va encima de la barra. */}
                    <div
                      data-testid="bar"
                      className={`mt-1 w-full max-w-9 rounded-t ${color}`}
                      style={{ height: `calc((100% - 1.25rem) * ${bar.total / highest.total})` }}
                    />
                  </>
                )}
              </div>
              <span className={`mt-2 block ${isCurrent ? 'font-bold' : 'text-muted'}`}>
                {bar.label}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function dayBars(days: DayTotal[]): Bar[] {
  return (
    days
      // El domingo solo ocupa espacio si se ganó algo.
      .filter(({ date, total }) => isoWeekday(date) !== 7 || total > 0)
      .map(({ date, total }) => ({
        from: date,
        to: date,
        total,
        label: formatWeekday(date),
        name: formatLongDate(date),
      }))
  );
}

function weekBars(days: DayTotal[]): Bar[] {
  const dayNumber = (date: DateKey) => Number(date.slice(8));
  return groupByWeek(days).map((week) => ({
    ...week,
    label:
      week.from === week.to
        ? String(dayNumber(week.from))
        : `${dayNumber(week.from)} – ${dayNumber(week.to)}`,
    name: week.from === week.to ? formatLongDate(week.from) : formatDayRange(week.from, week.to),
  }));
}
