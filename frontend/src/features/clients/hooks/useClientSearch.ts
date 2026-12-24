import { keepPreviousData, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import type { AppError } from '@/shared/lib/errors';
import { queryKeys } from '@/shared/lib/query-keys';
import { searchClients, type ClientResult } from '../api/clients.api';

/** Resultados mientras se escribe. Deja los anteriores a la vista hasta que lleguen los nuevos. */
export function useClientSearch(text: string): UseQueryResult<ClientResult[], AppError> {
  const query = useDebouncedValue(text.trim());
  return useQuery<ClientResult[], AppError>({
    queryKey: queryKeys.clients.search(query),
    queryFn: () => searchClients(query),
    placeholderData: keepPreviousData,
  });
}
