import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';
import { useAgendaRefresh } from '@/features/agenda/hooks/useAgendaRefresh';
import type { WorkingHours } from '@/features/agenda/lib/agenda-types';
import { useToast } from '@/shared/hooks/useToast';
import type { AppError } from '@/shared/lib/errors';
import { queryKeys } from '@/shared/lib/query-keys';
import { fetchWorkingHours, replaceWorkingHours } from '../api/working-hours.api';
import { replaceDays, type DayHours } from '../lib/day-hours';

interface DaysChange {
  weekdays: number[];
  /** null: cerrado. */
  hours: DayHours | null;
}

/** Guarda el mismo horario en uno o varios días, sin tocar los demás. */
export function useSaveWorkingHours(): UseMutationResult<WorkingHours[], AppError, DaysChange> {
  const queryClient = useQueryClient();
  const refreshAgenda = useAgendaRefresh();
  const showToast = useToast();

  return useMutation<WorkingHours[], AppError, DaysChange>({
    mutationFn: async ({ weekdays, hours }) => {
      // Se guarda la semana completa: se parte de la que hay ahora en la base, no de la que se
      // cargó al abrir la pantalla, para no deshacer un cambio hecho en otro dispositivo.
      const week = await fetchWorkingHours();
      return replaceWorkingHours(replaceDays(week, weekdays, hours));
    },
    onSuccess: (week) => {
      queryClient.setQueryData(queryKeys.workingHours, week);
      refreshAgenda();
      showToast({ message: 'Horario guardado' });
    },
  });
}
