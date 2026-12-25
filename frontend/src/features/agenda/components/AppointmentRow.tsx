import { Check } from 'lucide-react';
import { formatClock, formatTimeRange } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { IconButton } from '@/shared/ui/IconButton';
import type { AppointmentItem } from '../lib/agenda-types';
import { serviceColor } from '@/features/services/lib/service-color';

interface AppointmentRowProps {
  item: AppointmentItem;
  timezone: string;
  highlighted: boolean;
  onOpen: () => void;
  onDone: () => void;
  busy: boolean;
}

export function AppointmentRow({
  item,
  timezone,
  highlighted,
  onOpen,
  onDone,
  busy,
}: AppointmentRowProps) {
  const { client, service, price, status } = item.appointment;
  const isDone = status === 'DONE';

  return (
    <div
      className={`flex items-center gap-2 rounded-2xl pr-2 ${highlighted ? 'bg-card-2 outline-2 outline-red' : 'bg-card'}`}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-current={highlighted || undefined}
        className="flex min-h-18 min-w-0 flex-1 items-center gap-3 rounded-2xl py-3 pl-3 text-left"
      >
        <span
          aria-hidden="true"
          className={`h-10 w-1.5 shrink-0 rounded-full ${isDone ? 'opacity-50' : ''}`}
          style={serviceColor(service.color)}
        />
        <span className="w-14 shrink-0 font-display text-2xl tracking-wide" aria-hidden="true">
          {formatClock(item.start, timezone)}
        </span>
        <span className="sr-only">{formatTimeRange(item, timezone)}</span>
        <span className="min-w-0">
          <span className={`block truncate font-semibold ${isDone ? 'text-muted' : ''}`}>
            {client.name}
          </span>
          <span className="block truncate text-sm text-muted">
            {service.name} · {formatMoney(price)}
          </span>
        </span>
      </button>
      {isDone ? (
        <span className="px-2 text-sm font-semibold text-ok">Hecho</span>
      ) : (
        <IconButton
          icon={Check}
          label={`Marcar como hecha la cita de ${client.name}`}
          onClick={onDone}
          disabled={busy}
          className="border border-line"
        />
      )}
    </div>
  );
}
