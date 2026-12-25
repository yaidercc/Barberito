import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { WorkingHours } from '@/features/agenda/lib/agenda-types';
import type { AppError } from '@/shared/lib/errors';
import { queryKeys } from '@/shared/lib/query-keys';
import { fetchWorkingHours } from '../api/working-hours.api';

/** Horario semanal, como bloques. */
export function useWorkingHours(): UseQueryResult<WorkingHours[], AppError> {
  return useQuery<WorkingHours[], AppError>({
    queryKey: queryKeys.workingHours,
    queryFn: fetchWorkingHours,
  });
}
