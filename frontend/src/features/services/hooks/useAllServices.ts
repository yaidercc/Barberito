import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { AppError } from '@/shared/lib/errors';
import { queryKeys } from '@/shared/lib/query-keys';
import { fetchAllServices, type ManagedService } from '../api/services.api';

/** Todos los servicios, también los desactivados. */
export function useAllServices(): UseQueryResult<ManagedService[], AppError> {
  return useQuery<ManagedService[], AppError>({
    queryKey: queryKeys.services.withInactive,
    queryFn: fetchAllServices,
  });
}
