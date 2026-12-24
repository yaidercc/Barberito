import { formatDuration, formatTimeRange } from '@/shared/lib/dates';
import { minutesBetween } from '@/shared/lib/intervals';
import type { FreeItem } from '../lib/agenda-types';

interface FreeRowProps {
  item: FreeItem;
  timezone: string;
  onBook: () => void;
}

export function FreeRow({ item, timezone, onBook }: FreeRowProps) {
  const range = formatTimeRange(item, timezone);

  return (
    <div
      className={`flex min-h-16 items-center justify-between gap-3 rounded-2xl border border-dashed px-4 py-1.5 ${item.isPast ? 'border-line' : 'border-ok/50'}`}
    >
      <p className="text-sm text-muted">
        <span className={`font-semibold ${item.isPast ? '' : 'text-ok'}`}>Libre</span>
        {` · ${range} · ${formatDuration(minutesBetween(item))}`}
      </p>
      {!item.isPast && (
        <button
          type="button"
          onClick={onBook}
          aria-label={`Agendar en el hueco de ${range}`}
          className="min-h-12 shrink-0 rounded-xl px-3 font-semibold text-ok"
        >
          + Agendar
        </button>
      )}
    </div>
  );
}
