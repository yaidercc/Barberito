import { formatShortDate, formatTime, formatTimeRange, toDateKey } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';
import type { Barber } from '@/features/barber/api/barber.api';
import { useTimeOff } from '../hooks/useTimeOff';
import type { TimeOff } from '../lib/agenda-types';

interface TimeOffSheetProps {
  barber: Barber;
  timeOff: TimeOff;
  onClose: () => void;
}

export function TimeOffSheet({ barber, timeOff, onClose }: TimeOffSheetProps) {
  const { unblock } = useTimeOff(barber.id);

  return (
    <Sheet title="Tiempo bloqueado" onClose={onClose}>
      <p className="font-semibold">{describeRange(timeOff, barber.timezone)}</p>
      {timeOff.reason && <p className="text-muted">{timeOff.reason}</p>}
      <Button
        variant="secondary"
        className="mt-6 w-full"
        onClick={() => {
          void unblock(timeOff);
          onClose();
        }}
      >
        Quitar bloqueo
      </Button>
    </Sheet>
  );
}

/** "lun 16 nov, 4:00 – 7:00 p. m.", o con las dos fechas si dura varios días. */
function describeRange({ starts_at, ends_at }: TimeOff, timezone: string): string {
  const range = { start: new Date(starts_at), end: new Date(ends_at) };
  const [from, to] = [toDateKey(range.start, timezone), toDateKey(range.end, timezone)];
  if (from === to) return `${formatShortDate(from)}, ${formatTimeRange(range, timezone)}`;
  return `${formatShortDate(from)}, ${formatTime(range.start, timezone)} – ${formatShortDate(to)}, ${formatTime(range.end, timezone)}`;
}
