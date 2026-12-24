import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useCallback } from 'react';
import { daysToRange, type DateKey } from '@/shared/lib/dates';
import type { AppError } from '@/shared/lib/errors';
import { queryKeys } from '@/shared/lib/query-keys';
import { fetchAgenda } from '../api/agenda.api';
import type { AgendaDay } from '../lib/agenda-types';
import { buildAgenda, type AgendaData } from '../lib/build-agenda';

interface UseAgendaInput {
  from: DateKey;
  to: DateKey;
  timezone: string;
  now: Date;
}

/** Agenda de un rango de días. Con cada `now` se vuelve a armar, sin volver a pedir los datos. */
export function useAgenda({
  from,
  to,
  timezone,
  now,
}: UseAgendaInput): UseQueryResult<AgendaDay[], AppError> {
  return useQuery<AgendaData, AppError, AgendaDay[]>({
    queryKey: queryKeys.agenda.range(from, to),
    queryFn: () => fetchAgenda(daysToRange(from, to, timezone)),
    select: useCallback(
      (data: AgendaData) => buildAgenda({ ...data, from, to, timezone, now }),
      [from, to, timezone, now],
    ),
  });
}
