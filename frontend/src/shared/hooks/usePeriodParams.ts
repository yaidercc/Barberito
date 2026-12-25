import { useSearchParams } from 'react-router';
import { isDateKey, type DateKey } from '@/shared/lib/dates';
import { PERIOD_VIEWS, type PeriodView } from '@/shared/lib/period';

interface PeriodParams {
  view: PeriodView;
  date: DateKey;
}

const isView = (value: string): value is PeriodView =>
  (PERIOD_VIEWS as readonly string[]).includes(value);

/** Vista y fecha del periodo que se ve. Viven en la dirección: `?vista=semana&fecha=2026-11-16`. */
export function usePeriodParams(today: DateKey) {
  const [params, setParams] = useSearchParams();
  const view = params.get('vista') ?? 'semana';
  const date = params.get('fecha') ?? today;
  const current: PeriodParams =
    isView(view) && isDateKey(date) ? { view, date } : { view: 'semana', date: today };

  /** Cambia de periodo o de vista. No llena el historial: "atrás" sale de la pantalla. */
  function show(next: Partial<PeriodParams>, { keepHistory = false } = {}) {
    const { view: vista, date: fecha } = { ...current, ...next };
    setParams({ vista, fecha }, { replace: !keepHistory });
  }

  /** Entra a un día desde la semana o el mes. "Atrás" vuelve a donde estaba. */
  function openDay(day: DateKey) {
    show({ view: 'dia', date: day }, { keepHistory: true });
  }

  return { ...current, show, openDay };
}
