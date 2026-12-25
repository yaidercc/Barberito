import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { createQueryClient } from '@/shared/lib/query-client';
import { queryKeys } from '@/shared/lib/query-keys';
import { barber } from '@/test/agenda';
import { updateBarber } from '../api/barber.api';
import { useUpdateBarber } from './useUpdateBarber';

vi.mock('../api/barber.api');

it('reemplaza el perfil guardado y vuelve a pedir las horas libres', async () => {
  const saved = { ...barber, slot_interval_min: 30 };
  vi.mocked(updateBarber).mockResolvedValue(saved);
  const queryClient = createQueryClient();
  const slotsKey = queryKeys.slots.of('service-1', '2026-11-16');
  queryClient.setQueryData(queryKeys.barber, barber);
  queryClient.setQueryData(slotsKey, []);

  const { result } = renderHook(() => useUpdateBarber(barber.id), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
  await act(() => result.current.mutateAsync({ slot_interval_min: 30 }));

  expect(updateBarber).toHaveBeenCalledWith('barber-1', { slot_interval_min: 30 });
  expect(queryClient.getQueryData(queryKeys.barber)).toEqual(saved);
  expect(queryClient.getQueryState(slotsKey)?.isInvalidated).toBe(true);
});
