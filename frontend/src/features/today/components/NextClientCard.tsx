import type { AppointmentItem } from '@/features/agenda/lib/agenda-types';
import { formatClock, formatDuration, formatTime } from '@/shared/lib/dates';
import { minutesBetween } from '@/shared/lib/intervals';

interface NextClientCardProps {
  item: AppointmentItem | undefined;
  now: Date;
  timezone: string;
  onOpen: (item: AppointmentItem) => void;
}

/** La próxima cita, para leerla en dos segundos. */
export function NextClientCard({ item, now, timezone, onOpen }: NextClientCardProps) {
  if (!item) {
    return <p className="mb-6 rounded-3xl bg-card p-5 text-muted">No tienes más citas hoy</p>;
  }

  const { client, service } = item.appointment;
  const wait = minutesBetween({ start: now, end: item.start });

  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className="mb-6 block w-full rounded-3xl bg-red p-5 text-left text-white"
    >
      <span className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold tracking-wider uppercase">Siguiente cliente</span>
        <span className="shrink-0 rounded-full bg-black/25 px-3 py-1 text-sm font-semibold">
          {wait > 0 ? `en ${formatDuration(wait)}` : 'ahora'}
        </span>
      </span>
      <span className="mt-2 flex items-end justify-between gap-3">
        <span className="min-w-0">
          <span className="block truncate font-display text-4xl tracking-wide">{client.name}</span>
          <span className="block">
            {service.name} · {formatDuration(minutesBetween(item))}
          </span>
        </span>
        <span className="shrink-0 font-display text-5xl" aria-hidden="true">
          {formatClock(item.start, timezone)}
        </span>
        <span className="sr-only">{formatTime(item.start, timezone)}</span>
      </span>
    </button>
  );
}
