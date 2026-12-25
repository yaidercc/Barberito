import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { AppError } from '@/shared/lib/errors';
import { queryKeys } from '@/shared/lib/query-keys';
import { updateBarber, type Barber, type BarberChanges } from '../api/barber.api';

/** Cambia el perfil. La app lo carga una sola vez, así que aquí se reemplaza el que ya tenía. */
export function useUpdateBarber(id: string): UseMutationResult<Barber, AppError, BarberChanges> {
  const queryClient = useQueryClient();
  return useMutation<Barber, AppError, BarberChanges>({
    mutationFn: (changes) => updateBarber(id, changes),
    onSuccess: (barber) => {
      queryClient.setQueryData(queryKeys.barber, barber);
      // Las horas libres dependen del intervalo de agenda.
      void queryClient.invalidateQueries({ queryKey: queryKeys.slots.all });
    },
  });
}
