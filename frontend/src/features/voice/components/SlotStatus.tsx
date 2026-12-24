import { CircleAlert, CircleCheck } from 'lucide-react';
import { formatTime } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Chip';
import type { SlotCheck } from '../lib/check-slot';

interface SlotStatusProps {
  check: SlotCheck;
  /** Horas libres cercanas, o null si todavía no se conocen. */
  alternatives: Date[] | null;
  timezone: string;
  onPick: (slot: Date) => void;
  onChangeDate: () => void;
}

/** Dice si la hora está libre y, si no, ofrece otras del mismo día. */
export function SlotStatus({
  check,
  alternatives,
  timezone,
  onPick,
  onChangeDate,
}: SlotStatusProps) {
  if (check.status === 'free') {
    return (
      <p role="status" className="flex items-center gap-2 font-semibold text-ok">
        <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
        Libre
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="flex items-center gap-2 font-semibold text-warn">
        <CircleAlert aria-hidden="true" className="size-5 shrink-0" />
        {describe(check)}
      </p>
      {alternatives?.length === 0 && (
        <>
          <p>No hay horas libres este día</p>
          <Button variant="secondary" onClick={onChangeDate}>
            Cambiar la fecha
          </Button>
        </>
      )}
      {alternatives && alternatives.length > 0 && (
        <div role="group" aria-label="Horas libres cercanas" className="grid grid-cols-3 gap-2">
          {alternatives.map((slot) => (
            <Chip key={slot.getTime()} selected={false} onClick={() => onPick(slot)}>
              {formatTime(slot, timezone)}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}

function describe(check: Exclude<SlotCheck, { status: 'free' }>): string {
  switch (check.status) {
    case 'past':
      return 'Esa hora ya pasó';
    case 'timeOff':
      return 'Tienes ese tiempo bloqueado';
    case 'outsideHours':
      return 'Está fuera de tu horario de trabajo';
    case 'appointment': {
      const { client, service } = check.appointment;
      return `Ocupado con ${client.name} (${service.name})`;
    }
  }
}
