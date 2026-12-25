import type { Barber } from '@/features/barber/api/barber.api';
import { useUpdateBarber } from '@/features/barber/hooks/useUpdateBarber';
import { useToast } from '@/shared/hooks/useToast';
import { Chip } from '@/shared/ui/Chip';
import { SettingsCard } from '@/shared/ui/SettingsCard';

/** Los únicos que acepta la base de datos. */
const INTERVALS = [15, 30, 60];

/** Cada cuánto se ofrecen horas para agendar. Se guarda al tocar una opción. */
export function SlotIntervalSection({ barber }: { barber: Barber }) {
  const showToast = useToast();
  const { mutate, isPending } = useUpdateBarber(barber.id);

  function choose(interval: number) {
    if (interval === barber.slot_interval_min) return;
    mutate(
      { slot_interval_min: interval },
      {
        onSuccess: () => showToast({ message: `Horas para agendar cada ${interval} minutos` }),
        onError: (error) => showToast({ message: error.message }),
      },
    );
  }

  return (
    <SettingsCard title="Agenda">
      <fieldset className="p-5" disabled={isPending} aria-busy={isPending}>
        <legend className="float-left mb-3 w-full">Ofrecer horas para agendar cada</legend>
        <div className="clear-both grid grid-cols-3 gap-2">
          {INTERVALS.map((interval) => (
            <Chip
              key={interval}
              selected={interval === barber.slot_interval_min}
              onClick={() => choose(interval)}
            >
              {interval} min
            </Chip>
          ))}
        </div>
      </fieldset>
    </SettingsCard>
  );
}
