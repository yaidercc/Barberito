import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';
import { useToast } from '@/shared/hooks/useToast';
import type { AppError } from '@/shared/lib/errors';
import { setAppointmentStatus } from '../api/appointments.api';
import type { AppointmentStatus } from '../lib/agenda-types';
import { useAgendaRefresh } from './useAgendaRefresh';

const MESSAGES: Record<AppointmentStatus, string> = {
  BOOKED: 'La cita volvió a la agenda',
  DONE: 'Cita marcada como hecha',
  NO_SHOW: 'Cita marcada como no asistió',
  CANCELLED: 'Cita cancelada',
};

interface StatusChange {
  id: string;
  status: AppointmentStatus;
}

/** Cambia el estado de una cita y lo avisa, con "Deshacer" si salió de la agenda o se completó. */
export function useAppointmentStatus() {
  const showToast = useToast();
  const refresh = useAgendaRefresh();
  const inFlight = useRef(false);

  // Los avisos van aquí y no en cada llamada: así salen aunque ya se haya cambiado de pantalla.
  const { mutate, isPending } = useMutation<void, AppError, StatusChange>({
    mutationFn: ({ id, status }) => setAppointmentStatus(id, status),
    onSuccess: (_data, { id, status }) =>
      showToast({
        message: MESSAGES[status],
        actions:
          status === 'BOOKED'
            ? undefined
            : [{ label: 'Deshacer', onClick: () => changeStatus(id, 'BOOKED') }],
      }),
    onError: (error) => showToast({ message: error.message }),
    onSettled: () => {
      inFlight.current = false;
      refresh();
    },
  });

  function changeStatus(id: string, status: AppointmentStatus) {
    // Un doble toque llega antes de que el botón se desactive.
    if (inFlight.current) return;
    inFlight.current = true;
    mutate({ id, status });
  }

  return { changeStatus, isPending };
}
