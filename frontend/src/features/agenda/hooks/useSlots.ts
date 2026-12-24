import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { isDateKey, type DateKey } from '@/shared/lib/dates';
import type { AppError } from '@/shared/lib/errors';
import { queryKeys } from '@/shared/lib/query-keys';
import { fetchSlots } from '../api/appointments.api';

/** Horas libres para un servicio en un día. Espera a que se escojan los dos. */
export function useSlots(
  serviceId: string | null,
  date: DateKey,
  movingId?: string,
): UseQueryResult<Date[], AppError> {
  return useQuery<Date[], AppError>({
    queryKey: queryKeys.slots.of(serviceId ?? '', date, movingId),
    queryFn: () => fetchSlots({ serviceId: serviceId ?? '', date, movingId }),
    enabled: serviceId !== null && isDateKey(date),
  });
}
