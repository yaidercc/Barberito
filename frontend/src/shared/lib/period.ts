import {
  addDays,
  addMonths,
  endOfMonth,
  formatDayRange,
  formatLongDate,
  formatMonth,
  startOfWeek,
  type DateKey,
} from './dates';

export const PERIOD_VIEWS = ['dia', 'semana', 'mes'] as const;
export type PeriodView = (typeof PERIOD_VIEWS)[number];

export interface Period {
  title: string;
  from: DateKey;
  to: DateKey;
  previous: DateKey;
  next: DateKey;
}

/** Los días que cubre una vista, su título y a qué fecha llevan las flechas. */
export function getPeriod(view: PeriodView, date: DateKey): Period {
  switch (view) {
    case 'dia':
      return {
        title: formatLongDate(date),
        from: date,
        to: date,
        previous: addDays(date, -1),
        next: addDays(date, 1),
      };
    case 'semana': {
      const from = startOfWeek(date);
      const to = addDays(from, 6);
      return {
        title: formatDayRange(from, to),
        from,
        to,
        previous: addDays(date, -7),
        next: addDays(date, 7),
      };
    }
    case 'mes':
      return {
        title: formatMonth(date),
        from: addMonths(date, 0),
        to: endOfMonth(date),
        previous: addMonths(date, -1),
        next: addMonths(date, 1),
      };
  }
}
