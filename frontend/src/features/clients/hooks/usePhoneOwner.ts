import { useQuery } from '@tanstack/react-query';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import type { AppError } from '@/shared/lib/errors';
import { queryKeys } from '@/shared/lib/query-keys';
import { searchClients, type ClientResult } from '../api/clients.api';

/** Con menos dígitos el número está incompleto y podría coincidir con varios clientes. */
const MIN_DIGITS = 10;

const digitsOf = (text: string) => text.replace(/\D/g, '');

/** El cliente que ya tiene ese teléfono, si hay uno. */
export function usePhoneOwner(phone: string): ClientResult | undefined {
  const digits = useDebouncedValue(digitsOf(phone));
  const { data } = useQuery<ClientResult[], AppError>({
    queryKey: queryKeys.clients.search(digits),
    queryFn: () => searchClients(digits),
    enabled: digits.length >= MIN_DIGITS,
  });
  if (digits.length < MIN_DIGITS) return undefined;
  // El guardado lleva indicativo (+57...) y el escrito puede no llevarlo.
  return data?.find((client) => client.phone && digitsOf(client.phone).endsWith(digits));
}
