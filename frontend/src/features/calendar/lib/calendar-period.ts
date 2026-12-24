import {
  addDays,
  addMonths,
  endOfMonth,
  formatDayRange,
  formatLongDate,
  formatMonth,
  startOfWeek,
  type DateKey,
} from '@/shared/lib/dates';
import type { CalendarView } from '../hooks/useCalendarParams';

export interface CalendarPeriod {
  title: string;
  from: DateKey;
  to: DateKey;
  previous: DateKey;
  next: DateKey;
}

/** Los días que cubre una vista, su título y a qué fecha llevan las flechas. */
export function getPeriod(view: CalendarView, date: DateKey): CalendarPeriod {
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
