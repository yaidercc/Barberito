import { Ban, Calendar, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { AgendaSheets } from '@/features/agenda/components/AgendaSheets';
import { DayTimeline } from '@/features/agenda/components/DayTimeline';
import { useAgenda } from '@/features/agenda/hooks/useAgenda';
import type { AgendaDay } from '@/features/agenda/lib/agenda-types';
import type { AgendaSheet } from '@/features/agenda/lib/sheet-types';
import type { Barber } from '@/features/barber/api/barber.api';
import { BarberGate } from '@/features/barber/components/BarberGate';
import { useNow } from '@/shared/hooks/useNow';
import { toDateKey } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { IconButton } from '@/shared/ui/IconButton';
import { QueryGate } from '@/shared/ui/QueryGate';
import { Tabs } from '@/shared/ui/Tabs';
import { MonthView } from '../components/MonthView';
import { WeekView } from '../components/WeekView';
import { useCalendarParams, type CalendarView } from '../hooks/useCalendarParams';
import { getPeriod } from '../lib/calendar-period';

const VIEW_OPTIONS: { value: CalendarView; label: string }[] = [
  { value: 'dia', label: 'Día' },
  { value: 'semana', label: 'Semana' },
  { value: 'mes', label: 'Mes' },
];

export function CalendarPage() {
  return <BarberGate>{(barber) => <CalendarContent barber={barber} />}</BarberGate>;
}

function CalendarContent({ barber }: { barber: Barber }) {
  const { timezone } = barber;
  const now = useNow();
  const today = toDateKey(now, timezone);
  const { view, date, show, openDay } = useCalendarParams(today);
  const { title, from, to, previous, next } = getPeriod(view, date);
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
      <header className="mb-4 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-muted">Calendario</h1>
          <p aria-live="polite" className="font-display text-3xl tracking-wide">
            {title}
          </p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <IconButton
            icon={ChevronLeft}
            label="Anterior"
            onClick={() => show({ date: previous })}
          />
          <Button variant="secondary" className="px-3" onClick={() => show({ date: today })}>
            Hoy
          </Button>
          <IconButton icon={ChevronRight} label="Siguiente" onClick={() => show({ date: next })} />
        </div>
      </header>

      <Tabs
        label="Vista"
        options={VIEW_OPTIONS}
        value={view}
        onChange={(value) => show({ view: value })}
      />
      <div className="my-4 grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => setSheet({ type: 'book', date: defaultDate })}>
          <Plus aria-hidden="true" className="size-5" />
          Agendar
        </Button>
        <Button
          variant="secondary"
          className="px-3"
          onClick={() => setSheet({ type: 'block', date: defaultDate })}
        >
          <Ban aria-hidden="true" className="size-5" />
          Bloquear tiempo
        </Button>
      </div>

      <QueryGate query={agenda}>{renderView}</QueryGate>
      <AgendaSheets barber={barber} sheet={sheet} onChange={setSheet} />
    </>
  );
}
