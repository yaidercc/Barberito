import { formatTimeRange } from '@/shared/lib/dates';
import type { TimeOffItem } from '../lib/agenda-types';

interface TimeOffRowProps {
  item: TimeOffItem;
  timezone: string;
  onOpen: () => void;
}

export function TimeOffRow({ item, timezone, onOpen }: TimeOffRowProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="min-h-16 w-full rounded-2xl bg-time-off px-4 py-2 text-left text-sm text-muted"
    >
      <span className="font-semibold text-cream">Bloqueado</span>
      {` · ${formatTimeRange(item, timezone)}`}
      {item.timeOff.reason && <span className="block">{item.timeOff.reason}</span>}
    </button>
  );
}
