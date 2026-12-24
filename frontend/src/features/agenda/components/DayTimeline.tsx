import { useAppointmentStatus } from '../hooks/useAppointmentStatus';
import type { AgendaDay, AgendaItem } from '../lib/agenda-types';
import { findCurrentAppointment } from '../lib/build-agenda';
import type { OpenSheet } from '../lib/sheet-types';
import { AppointmentRow } from './AppointmentRow';
import { FreeRow } from './FreeRow';
import { TimeOffRow } from './TimeOffRow';

interface DayTimelineProps {
  day: AgendaDay;
  timezone: string;
  now: Date;
  onOpenSheet: OpenSheet;
}

/** Un día como lista: citas, huecos libres y bloqueos, en orden. */
export function DayTimeline({ day, timezone, now, onOpenSheet }: DayTimelineProps) {
  const { changeStatus, isPending } = useAppointmentStatus();
  const current = findCurrentAppointment(day.items, now);

  function renderItem(item: AgendaItem) {
    switch (item.type) {
      case 'appointment':
        return (
          <AppointmentRow
            item={item}
            timezone={timezone}
            highlighted={item === current}
            busy={isPending}
            onOpen={() => onOpenSheet({ type: 'appointment', appointment: item.appointment })}
            onDone={() => changeStatus(item.appointment.id, 'DONE')}
          />
        );
      case 'free':
        return (
          <FreeRow
            item={item}
            timezone={timezone}
            onBook={() => onOpenSheet({ type: 'book', date: day.date, within: item })}
          />
        );
      case 'timeOff':
        return (
          <TimeOffRow
            item={item}
            timezone={timezone}
            onOpen={() => onOpenSheet({ type: 'timeOff', timeOff: item.timeOff })}
          />
        );
    }
  }

  return (
    <ul aria-label="Agenda del día" className="flex flex-col gap-2.5">
      {day.items.map((item) => (
        <li key={`${item.type}-${item.start.getTime()}`}>{renderItem(item)}</li>
      ))}
    </ul>
  );
}
