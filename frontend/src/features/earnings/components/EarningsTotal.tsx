import { formatMoney } from '@/shared/lib/money';
import type { PeriodView } from '@/shared/lib/period';
import { changePercent } from '../lib/compare';

/** Con qué se compara, según si el periodo va en curso o ya terminó. */
const REFERENCE: Record<PeriodView, { ongoing: string; finished: string }> = {
  dia: { ongoing: 'ayer a esta hora', finished: 'el día anterior' },
  semana: { ongoing: 'la semana pasada a esta altura', finished: 'la semana anterior' },
  mes: { ongoing: 'el mes pasado a esta altura', finished: 'el mes anterior' },
};

interface EarningsTotalProps {
  total: number;
  previousTotal: number | null;
  view: PeriodView;
  ongoing: boolean;
}

/** Lo ganado en el periodo y si va mejor o peor que antes. */
export function EarningsTotal({ total, previousTotal, view, ongoing }: EarningsTotalProps) {
  return (
    <div className="my-5">
      <p className="text-sm text-muted">Total ganado</p>
      <p className="font-display text-6xl tracking-wide text-gold">{formatMoney(total)}</p>
      {previousTotal !== null && (
        <Change
          total={total}
          previous={previousTotal}
          reference={REFERENCE[view][ongoing ? 'ongoing' : 'finished']}
        />
      )}
    </div>
  );
}

function Change({
  total,
  previous,
  reference,
}: {
  total: number;
  previous: number;
  reference: string;
}) {
  const change = changePercent(total, previous);
  if (change === null) return null;
  if (change === 0) {
    return (
      <p className="font-semibold text-muted">
        {total === previous ? 'Igual' : 'Casi igual'} que {reference}
      </p>
    );
  }

  const isUp = change > 0;
  return (
    <p className={`font-semibold ${isUp ? 'text-ok' : 'text-bad'}`}>
      <span aria-hidden="true">{isUp ? '▲ ' : '▼ '}</span>
      {Math.abs(change).toLocaleString('es-CO')} % {isUp ? 'más' : 'menos'} que {reference}
    </p>
  );
}
