import { Plus, Scissors } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { AgendaSheets } from '@/features/agenda/components/AgendaSheets';
import { DayTimeline } from '@/features/agenda/components/DayTimeline';
import { NoSchedule } from '@/features/agenda/components/NoSchedule';
import { useAgenda } from '@/features/agenda/hooks/useAgenda';
import type { AgendaDay } from '@/features/agenda/lib/agenda-types';
import { findNextAppointment } from '@/features/agenda/lib/build-agenda';
import type { AgendaSheet, OpenSheet } from '@/features/agenda/lib/sheet-types';
import type { Barber } from '@/features/barber/api/barber.api';
import { BarberGate } from '@/features/barber/components/BarberGate';
import { useNow } from '@/shared/hooks/useNow';
import { formatLongDate, toDateKey } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PageHeader } from '@/shared/ui/PageHeader';
import { QueryGate } from '@/shared/ui/QueryGate';
import { NextClientCard } from '../components/NextClientCard';

export function TodayPage() {
  return <BarberGate>{(barber) => <Today barber={barber} />}</BarberGate>;
}

function Today({ barber }: { barber: Barber }) {
  const { timezone } = barber;
  const now = useNow();
  const today = toDateKey(now, timezone);
  const agenda = useAgenda({ from: today, to: today, timezone, now });
  const [sheet, setSheet] = useState<AgendaSheet | null>(null);
  const day = agenda.data?.[0];

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <PageHeader title="Hoy" eyebrow={formatLongDate(today)} />
        {day && (
          <p className="shrink-0 text-right text-muted">
            Ganado hoy
            <span className="block font-display text-4xl tracking-wide text-gold">
              {formatMoney(day.summary.earned)}
            </span>
          </p>
        )}
      </div>
      <QueryGate query={agenda}>
        {(days) =>
          days.map((current) => (
            <TodayAgenda
              key={current.date}
              day={current}
              now={now}
              timezone={timezone}
              onOpenSheet={setSheet}
            />
          ))
        }
      </QueryGate>
      <AgendaSheets barber={barber} sheet={sheet} onChange={setSheet} />
    </>
  );
}

interface TodayAgendaProps {
  day: AgendaDay;
  now: Date;
  timezone: string;
  onOpenSheet: OpenSheet;
}

function TodayAgenda({ day, now, timezone, onOpenSheet }: TodayAgendaProps) {
  if (day.items.length === 0) {
    if (!day.hasSchedule) return <NoSchedule />;
    return (
      <>
        <EmptyState icon={Scissors} message="Hoy no trabajas" />
        <Link
          to="/app/calendario"
          className="flex min-h-12 items-center justify-center font-semibold text-gold underline"
        >
          Ver el calendario
        </Link>
      </>
    );
  }

  const count = day.summary.appointments;
  return (
    <>
      <NextClientCard
        item={findNextAppointment(day.items, now)}
        now={now}
        timezone={timezone}
        onOpen={({ appointment }) => onOpenSheet({ type: 'appointment', appointment })}
      />
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl tracking-wide">Agenda del día</h2>
          <p className="text-sm text-muted">{count === 1 ? '1 cita' : `${count} citas`}</p>
        </div>
        <Button variant="secondary" onClick={() => onOpenSheet({ type: 'book', date: day.date })}>
          <Plus aria-hidden="true" className="size-5" />
          Agendar
        </Button>
      </div>
      <DayTimeline day={day} timezone={timezone} now={now} onOpenSheet={onOpenSheet} />
    </>
  );
}
