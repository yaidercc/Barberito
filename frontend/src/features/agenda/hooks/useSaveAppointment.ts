import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/lib/query-keys';
import {
  createAppointment,
  rescheduleAppointment,
  type AppointmentMove,
  type CreatedAppointment,
  type NewAppointment,
} from '../api/appointments.api';
import { useAgendaRefresh } from './useAgendaRefresh';

/** Crear y mover citas. Refresca también si falla: puede que la hora ya no esté libre. */
export function useSaveAppointment() {
  const queryClient = useQueryClient();
  const refresh = useAgendaRefresh();

  async function create(input: NewAppointment): Promise<CreatedAppointment> {
    try {
      const created = await createAppointment(input);
      void queryClient.invalidateQueries({ queryKey: queryKeys.clients.all });
      return created;
    } finally {
      refresh();
    }
  }

  async function move(input: AppointmentMove): Promise<void> {
    try {
      await rescheduleAppointment(input);
    } finally {
      refresh();
    }
  }

  return { create, move };
}
