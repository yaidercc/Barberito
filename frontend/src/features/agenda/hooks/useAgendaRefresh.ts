import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { queryKeys } from '@/shared/lib/query-keys';

/** Vuelve a pedir la agenda y las horas libres. Se llama después de cada cambio. */
export function useAgendaRefresh(): () => void {
  const queryClient = useQueryClient();
  return useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.agenda.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.slots.all });
  }, [queryClient]);
}
