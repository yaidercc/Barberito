import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { AppError } from '@/shared/lib/errors';
import { queryKeys } from '@/shared/lib/query-keys';
import { fetchBarber, type Barber } from '../api/barber.api';

/** Perfil del barbero. Casi no cambia: se carga una vez por sesión. */
export function useBarber(): UseQueryResult<Barber, AppError> {
  return useQuery<Barber, AppError>({
    queryKey: queryKeys.barber,
    queryFn: fetchBarber,
    staleTime: Infinity,
    gcTime: Infinity,
  });
}
