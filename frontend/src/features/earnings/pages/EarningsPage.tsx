import type { Barber } from '@/features/barber/api/barber.api';
import { BarberGate } from '@/features/barber/components/BarberGate';
import { useNow } from '@/shared/hooks/useNow';
import { usePeriodParams } from '@/shared/hooks/usePeriodParams';
import { toDateKey } from '@/shared/lib/dates';
import { getPeriod } from '@/shared/lib/period';
import { PeriodHeader } from '@/shared/ui/PeriodHeader';
import { QueryGate } from '@/shared/ui/QueryGate';
import { EarningsBars } from '../components/EarningsBars';
import { EarningsStats } from '../components/EarningsStats';
import { EarningsTotal } from '../components/EarningsTotal';
import { useEarnings } from '../hooks/useEarnings';
import { isOngoing } from '../lib/compare';

export function EarningsPage() {
  return <BarberGate>{(barber) => <Earnings barber={barber} />}</BarberGate>;
}

function Earnings({ barber: { timezone } }: { barber: Barber }) {
  const now = useNow();
  const today = toDateKey(now, timezone);
  const { view, date, show } = usePeriodParams(today);
  // Todavía no hay ganancias en el futuro: una fecha así muestra el periodo actual.
  const period = getPeriod(view, date > today ? today : date);
  const { summary, previousTotal } = useEarnings({ view, period, timezone, now });

  return (
    <>
      <PeriodHeader
        heading="Ganancias"
        period={period}
        view={view}
        today={today}
        canGoNext={period.to < today}
        onChange={show}
      />
      <QueryGate query={summary}>
        {(data) => (
          <>
            <EarningsTotal
              total={data.total}
              previousTotal={previousTotal}
              view={view}
              ongoing={isOngoing(period, now, timezone)}
            />
            {data.services === 0 ? (
              <p className="rounded-2xl bg-card p-5 text-muted">
                No hay citas hechas en este periodo. Aquí suman las que marcas como “Hecho”.
              </p>
            ) : (
              view !== 'dia' && <EarningsBars days={data.days} view={view} today={today} />
            )}
            <EarningsStats summary={data} view={view} />
          </>
        )}
      </QueryGate>
    </>
  );
}
