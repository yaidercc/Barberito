import { Ban, Calendar, Plus } from 'lucide-react';
import { useState } from 'react';
import { AgendaSheets } from '@/features/agenda/components/AgendaSheets';
import { DayTimeline } from '@/features/agenda/components/DayTimeline';
import { NoSchedule } from '@/features/agenda/components/NoSchedule';
import { useAgenda } from '@/features/agenda/hooks/useAgenda';
import type { AgendaDay } from '@/features/agenda/lib/agenda-types';
import type { AgendaSheet } from '@/features/agenda/lib/sheet-types';
import type { Barber } from '@/features/barber/api/barber.api';
import { BarberGate } from '@/features/barber/components/BarberGate';
import { useNow } from '@/shared/hooks/useNow';
import { usePeriodParams } from '@/shared/hooks/usePeriodParams';
import { toDateKey } from '@/shared/lib/dates';
import { getPeriod } from '@/shared/lib/period';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PeriodHeader } from '@/shared/ui/PeriodHeader';
import { QueryGate } from '@/shared/ui/QueryGate';
import { MonthView } from '../components/MonthView';
import { WeekView } from '../components/WeekView';

export function CalendarPage() {
  return <BarberGate>{(barber) => <CalendarContent barber={barber} />}</BarberGate>;
}

function CalendarContent({ barber }: { barber: Barber }) {
  const { timezone } = barber;
  const now = useNow();
  const today = toDateKey(now, timezone);
  const { view, date, show, openDay } = usePeriodParams(today);
  const period = getPeriod(view, date);
  const { from, to } = period;
  const agenda = useAgenda({ from, to, timezone, now });
  const [sheet, setSheet] = useState<AgendaSheet | null>(null);

  // Los botones de arriba no dicen qué día: hoy si está a la vista, o el primero que se ve.
  const defaultDate = today >= from && today <= to ? today : from;

  function renderView(days: AgendaDay[]) {
    switch (view) {
      case 'dia':
        return days.map((day) =>
          day.items.length > 0 ? (
            <DayTimeline
              key={day.date}
              day={day}
              timezone={timezone}
              now={now}
              onOpenSheet={setSheet}
            />
          ) : !day.hasSchedule ? (
            <NoSchedule key={day.date} />
          ) : (
            <EmptyState key={day.date} icon={Calendar} message="Este día no trabajas" />
          ),
        );
      case 'semana':
        return (
          <WeekView
            days={days}
            timezone={timezone}
            slotInterval={barber.slot_interval_min}
            now={now}
            onOpenSheet={setSheet}
            onOpenDay={openDay}
          />
        );
      case 'mes':
        return <MonthView days={days} today={today} onOpenDay={openDay} />;
    }
  }

  return (
    <>
      <PeriodHeader
        heading="Calendario"
        period={period}
        view={view}
        today={today}
        onChange={show}
      />
      <div className="my-4 grid grid-cols-[auto_1fr] gap-2">
        <Button variant="secondary" onClick={() => setSheet({ type: 'book', date: defaultDate })}>
          <Plus aria-hidden="true" className="size-5" />
          Agendar
        </Button>
        <Button variant="secondary" onClick={() => setSheet({ type: 'block', date: defaultDate })}>
          <Ban aria-hidden="true" className="size-5" />
          Bloquear tiempo
        </Button>
      </div>

      <QueryGate query={agenda}>{renderView}</QueryGate>
      <AgendaSheets barber={barber} sheet={sheet} onChange={setSheet} />
    </>
  );
}
