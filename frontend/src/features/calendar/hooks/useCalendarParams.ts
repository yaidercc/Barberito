import { useSearchParams } from 'react-router';
import { isDateKey, type DateKey } from '@/shared/lib/dates';

export const CALENDAR_VIEWS = ['dia', 'semana', 'mes'] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

interface CalendarParams {
  view: CalendarView;
  date: DateKey;
}

const isView = (value: string): value is CalendarView =>
  (CALENDAR_VIEWS as readonly string[]).includes(value);

/** Vista y fecha del calendario. Viven en la dirección: `?vista=semana&fecha=2026-11-16`. */
export function useCalendarParams(today: DateKey) {
  const [params, setParams] = useSearchParams();
  const view = params.get('vista') ?? 'semana';
  const date = params.get('fecha') ?? today;
  const current: CalendarParams =
    isView(view) && isDateKey(date) ? { view, date } : { view: 'semana', date: today };

  /** Cambia de periodo o de vista. No llena el historial: "atrás" sale del calendario. */
  function show(next: Partial<CalendarParams>, { keepHistory = false } = {}) {
    const { view: vista, date: fecha } = { ...current, ...next };
    setParams({ vista, fecha }, { replace: !keepHistory });
  }

  /** Entra a un día desde la semana o el mes. "Atrás" vuelve a donde estaba. */
  function openDay(day: DateKey) {
    show({ view: 'dia', date: day }, { keepHistory: true });
  }

  return { ...current, show, openDay };
}
