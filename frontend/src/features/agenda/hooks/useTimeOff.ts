import { useToast } from '@/shared/hooks/useToast';
import { toAppError } from '@/shared/lib/errors';
import { fetchBookedWithin } from '../api/appointments.api';
import { createTimeOff, deleteTimeOff, type NewTimeOff } from '../api/time-off.api';
import type { Appointment, TimeOff } from '../lib/agenda-types';
import { useAgendaRefresh } from './useAgendaRefresh';

/** Bloquear y desbloquear tiempo. */
export function useTimeOff(barberId: string) {
  const showToast = useToast();
  const refresh = useAgendaRefresh();

  /** Guarda el bloqueo y devuelve las citas que quedaron dentro: no se cancelan solas. */
  async function block(input: Omit<NewTimeOff, 'barberId'>): Promise<Appointment[]> {
    await createTimeOff({ ...input, barberId });
    refresh();
    showToast({ message: 'Tiempo bloqueado' });
    try {
      return await fetchBookedWithin(input);
    } catch {
      // El bloqueo ya quedó guardado: no se puede mostrar esto como si hubiera fallado.
      showToast({ message: 'Tiempo bloqueado. Revisa si tenías citas en ese rato' });
      return [];
    }
  }

  async function restore({ starts_at, ends_at, reason }: TimeOff): Promise<void> {
    try {
      await createTimeOff({
        barberId,
        start: new Date(starts_at),
        end: new Date(ends_at),
        reason,
      });
      showToast({ message: 'El bloqueo volvió a la agenda' });
    } catch (error) {
      showToast({ message: toAppError(error).message });
    } finally {
      refresh();
    }
  }

  async function unblock(timeOff: TimeOff): Promise<void> {
    try {
      await deleteTimeOff(timeOff.id);
      showToast({
        message: 'Bloqueo quitado',
        actions: [{ label: 'Deshacer', onClick: () => void restore(timeOff) }],
      });
    } catch (error) {
      showToast({ message: toAppError(error).message });
    } finally {
      refresh();
    }
  }

  return { block, unblock };
}
