import { formatLongDate, formatShortDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import type { PeriodView } from '@/shared/lib/period';
import type { EarningsSummary } from '../lib/summarize';

const NONE = '—';

/** Los datos sueltos del periodo. */
export function EarningsStats({ summary, view }: { summary: EarningsSummary; view: PeriodView }) {
  const { services, averageTicket, bestDay, noShows } = summary;

  return (
    <dl className="mt-4 grid grid-cols-2 gap-2.5">
      <Stat label="Servicios" value={String(services)} />
      <Stat
        label="Ticket promedio"
        value={averageTicket === null ? NONE : formatMoney(averageTicket)}
      />
      {view !== 'dia' && (
        <Stat label="Día más fuerte" value={bestDay ? dayLabel(bestDay.date, view) : NONE} />
      )}
      <Stat
        label="No asistieron"
        value={String(noShows)}
        className={noShows > 0 ? 'text-bad' : ''}
      />
    </dl>
  );
}

/** En la semana basta "Viernes"; en el mes hace falta la fecha. */
function dayLabel(date: string, view: PeriodView): string {
  return view === 'semana' ? (formatLongDate(date).split(',')[0] ?? '') : formatShortDate(date);
}

function Stat({
  label,
  value,
  className = '',
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className="rounded-2xl bg-card p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`font-display text-3xl tracking-wide ${className}`}>{value}</dd>
    </div>
  );
}
