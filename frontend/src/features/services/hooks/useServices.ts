import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { AppError } from '@/shared/lib/errors';
import { queryKeys } from '@/shared/lib/query-keys';
import { fetchActiveServices, type Service } from '../api/services.api';

/** Servicios que se pueden agendar. */
export function useServices(): UseQueryResult<Service[], AppError> {
  return useQuery<Service[], AppError>({
    queryKey: queryKeys.services.active,
    queryFn: fetchActiveServices,
  });
}
