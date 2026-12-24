import type { UseQueryResult } from '@tanstack/react-query';
import { formatClock, formatTime, toTimeInput } from '@/shared/lib/dates';
import type { AppError } from '@/shared/lib/errors';
import { Chip } from '@/shared/ui/Chip';
import { QueryGate } from '@/shared/ui/QueryGate';

interface SlotPickerProps {
  query: UseQueryResult<Date[], AppError>;
  /** Hora que se ofrece aunque no venga en la lista: la que ya tiene la cita que se mueve. */
  extra: Date | null;
  selected: Date | null;
  timezone: string;
  onSelect: (startsAt: Date) => void;
}

/** Horas libres como botones, separadas en mañana y tarde. */
export function SlotPicker({ query, extra, selected, timezone, onSelect }: SlotPickerProps) {
  return (
    <QueryGate query={query}>
      {(slots) => {
        const options = withExtra(slots, extra);
        if (options.length === 0) {
          return <p className="py-3 text-muted">No hay horas libres este día</p>;
        }
        const isMorning = (slot: Date) => toTimeInput(slot, timezone) < '12:00';
        const groups = [
          { label: 'Mañana', slots: options.filter(isMorning) },
          { label: 'Tarde', slots: options.filter((slot) => !isMorning(slot)) },
        ];
        return groups
          .filter((group) => group.slots.length > 0)
          .map((group) => (
            <div key={group.label} role="group" aria-label={group.label} className="mb-3">
              <p aria-hidden="true" className="mb-1.5 text-sm text-muted">
                {group.label}
              </p>
              <div className="grid grid-cols-4 gap-2">
                {group.slots.map((slot) => (
                  <Chip
                    key={slot.getTime()}
                    selected={slot.getTime() === selected?.getTime()}
                    aria-label={formatTime(slot, timezone)}
                    onClick={() => onSelect(slot)}
                  >
                    {formatClock(slot, timezone)}
                  </Chip>
                ))}
              </div>
            </div>
          ));
      }}
    </QueryGate>
  );
}

function withExtra(slots: Date[], extra: Date | null): Date[] {
  if (!extra || slots.some((slot) => slot.getTime() === extra.getTime())) return slots;
  return [...slots, extra].sort((a, b) => a.getTime() - b.getTime());
}
