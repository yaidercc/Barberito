import type { AgendaDay } from '@/features/agenda/lib/agenda-types';
import { formatLongDate, isoWeekday, type DateKey } from '@/shared/lib/dates';

const WEEKDAYS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

interface MonthViewProps {
  /** Todos los días de un mes, desde el primero. */
  days: AgendaDay[];
  today: DateKey;
  onOpenDay: (day: DateKey) => void;
}

export function MonthView({ days, today, onOpenDay }: MonthViewProps) {
  const [first] = days;
  if (!first) return null;

  return (
    <>
      <div aria-hidden="true" className="mb-2 grid grid-cols-7 text-center text-xs text-muted">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday}>{weekday}</span>
        ))}
      </div>
      <ul className="grid grid-cols-7 gap-1">
        {days.map((day, index) => (
          <li
            key={day.date}
            // El primer día cae en su columna; los demás lo siguen.
            style={index === 0 ? { gridColumnStart: isoWeekday(first.date) } : undefined}
          >
            <DayCell day={day} isToday={day.date === today} onOpen={() => onOpenDay(day.date)} />
          </li>
        ))}
      </ul>
    </>
  );
}

interface DayCellProps {
  day: AgendaDay;
  isToday: boolean;
  onOpen: () => void;
}

function DayCell({ day, isToday, onOpen }: DayCellProps) {
  const { appointments, bookedMinutes, freeMinutes } = day.summary;
  const total = bookedMinutes + freeMinutes;
  const occupancy = total > 0 ? Math.round((bookedMinutes / total) * 100) : 0;
  const isClosed = day.items.length === 0;
  const count = appointments === 1 ? '1 cita' : `${appointments} citas`;
  const status = isClosed ? 'cerrado' : `${count}, ${occupancy} % ocupado`;

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${formatLongDate(day.date)}: ${status}`}
      aria-current={isToday ? 'date' : undefined}
      className={`flex min-h-16 w-full flex-col items-center justify-between rounded-xl px-1.5 py-2 aria-[current=date]:outline-2 aria-[current=date]:outline-red ${isClosed ? 'bg-ink text-muted' : 'bg-card'}`}
    >
      <span className="font-display text-xl leading-none">{Number(day.date.slice(8))}</span>
      <span className="text-xs text-muted">{appointments > 0 && appointments}</span>
      {!isClosed && (
        <span className="h-1 w-full overflow-hidden rounded-full bg-line">
          <span className="block h-full bg-gold" style={{ width: `${occupancy}%` }} />
        </span>
      )}
    </button>
  );
}
