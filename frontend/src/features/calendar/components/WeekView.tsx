import type { MouseEvent } from 'react';
import type { AgendaDay, AgendaItem, FreeItem } from '@/features/agenda/lib/agenda-types';
import { serviceColor, serviceTint } from '@/features/services/lib/service-color';
import type { OpenSheet } from '@/features/agenda/lib/sheet-types';
import {
  formatLongDate,
  formatShortDate,
  formatTimeRange,
  formatWeekday,
  toDateKey,
  type DateKey,
} from '@/shared/lib/dates';
import { layoutWeek, timeAtOffset, type Box } from '../lib/week-layout';

/** Un hueco más bajo no tiene espacio para la palabra "Libre". */
const MIN_LABEL_HEIGHT = 24;

interface WeekViewProps {
  days: AgendaDay[];
  timezone: string;
  slotInterval: number;
  now: Date;
  onOpenSheet: OpenSheet;
  onOpenDay: (day: DateKey) => void;
}

export function WeekView({
  days,
  timezone,
  slotInterval,
  now,
  onOpenSheet,
  onOpenDay,
}: WeekViewProps) {
  const { hours, height, columns } = layoutWeek(days, timezone, now);
  const today = toDateKey(now, timezone);
  const gridTemplateColumns = `1.25rem repeat(${columns.length}, minmax(0, 1fr))`;

  function book(event: MouseEvent, date: DateKey, item: FreeItem) {
    // Con el teclado no hay posición (detail es 0): vale el inicio del hueco.
    const offsetY =
      event.detail === 0 ? 0 : event.clientY - event.currentTarget.getBoundingClientRect().top;
    const start = timeAtOffset(item, offsetY, slotInterval);
    onOpenSheet({ type: 'book', date, within: { start, end: item.end } });
  }

  return (
    <>
      <div className="sticky top-1.5 z-10 grid gap-x-1 bg-bg pb-2" style={{ gridTemplateColumns }}>
        <span />
        {columns.map(({ date }) => (
          <button
            key={date}
            type="button"
            onClick={() => onOpenDay(date)}
            aria-label={`Ver ${formatLongDate(date)}`}
            aria-current={date === today ? 'date' : undefined}
            className="flex min-h-14 flex-col items-center justify-center rounded-xl aria-[current=date]:bg-red aria-[current=date]:text-white"
          >
            <span className="text-xs uppercase">{formatWeekday(date)}</span>
            <span className="font-display text-2xl leading-none">{Number(date.slice(8))}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-x-1" style={{ gridTemplateColumns }}>
        <div aria-hidden="true" className="relative text-xs text-muted" style={{ height }}>
          {hours.map((hour, index) => (
            <span key={hour} className="absolute" style={{ top: (height / hours.length) * index }}>
              {((hour + 11) % 12) + 1}
            </span>
          ))}
        </div>
        {columns.map(({ date, working, blocks, nowTop }) => (
          <div
            key={date}
            role="group"
            aria-label={formatLongDate(date)}
            className="relative rounded-lg bg-ink"
            style={{ height }}
          >
            {working.map((box) => (
              <div key={box.top} className="absolute inset-x-0 bg-bg" style={box} />
            ))}
            {blocks.map(({ item, ...box }) => (
              <WeekBlock
                key={`${item.type}-${item.start.getTime()}`}
                item={item}
                box={box}
                label={`${formatShortDate(date)}, ${formatTimeRange(item, timezone)}`}
                onOpenSheet={onOpenSheet}
                onBook={(event, free) => book(event, date, free)}
              />
            ))}
            {nowTop !== null && (
              <div
                data-testid="now-line"
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 h-0.5 bg-red"
                style={{ top: nowTop }}
              />
            )}
          </div>
        ))}
      </div>

      <Legend days={days} />
    </>
  );
}

interface WeekBlockProps {
  item: AgendaItem;
  box: Box;
  /** Día y hora, para el nombre accesible. */
  label: string;
  onOpenSheet: OpenSheet;
  onBook: (event: MouseEvent, item: FreeItem) => void;
}

const BLOCK_CLASS =
  'absolute inset-x-0 overflow-hidden rounded-md px-1 pt-1 text-left text-[11px] leading-4 flex items-start';

function WeekBlock({ item, box, label, onOpenSheet, onBook }: WeekBlockProps) {
  switch (item.type) {
    case 'appointment': {
      const { appointment } = item;
      const { client, service, status } = appointment;
      const isDone = status === 'DONE';
      return (
        <button
          type="button"
          onClick={() => onOpenSheet({ type: 'appointment', appointment })}
          aria-label={`${client.name}, ${service.name}, ${label}${isDone ? ', hecho' : ''}`}
          className={`${BLOCK_CLASS} border-l-3 font-semibold ${isDone ? 'text-muted' : ''}`}
          style={{ ...box, ...serviceTint(service.color, isDone) }}
        >
          <span className="truncate">{client.name.split(' ')[0]}</span>
        </button>
      );
    }
    case 'timeOff':
      return (
        <button
          type="button"
          onClick={() => onOpenSheet({ type: 'timeOff', timeOff: item.timeOff })}
          aria-label={`Bloqueado, ${label}`}
          className={`${BLOCK_CLASS} bg-time-off text-muted`}
          style={box}
        >
          <span className="truncate">Bloqueado</span>
        </button>
      );
    case 'free':
      if (item.isPast) return null;
      return (
        <button
          type="button"
          onClick={(event) => onBook(event, item)}
          aria-label={`Agendar en el hueco libre, ${label}`}
          className={`${BLOCK_CLASS} bg-ok/10 text-ok`}
          style={box}
        >
          {box.height >= MIN_LABEL_HEIGHT && 'Libre'}
        </button>
      );
  }
}

/** Qué servicio es cada color, solo de los que salen en la semana. */
function Legend({ days }: { days: AgendaDay[] }) {
  const services = new Map(
    days
      .flatMap((day) => day.items)
      .filter((item) => item.type === 'appointment')
      .map(({ appointment: { service } }) => [service.id, service]),
  );
  if (services.size === 0) return null;

  return (
    <ul aria-label="Colores de los servicios" className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
      {[...services.values()].map((service) => (
        <li key={service.id} className="flex items-center gap-2 text-sm text-muted">
          <span
            aria-hidden="true"
            className="size-3 rounded-sm"
            style={serviceColor(service.color)}
          />
          {service.name}
        </li>
      ))}
    </ul>
  );
}
