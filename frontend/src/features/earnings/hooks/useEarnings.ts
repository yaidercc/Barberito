import { queryOptions, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useCallback } from 'react';
import { daysToRange } from '@/shared/lib/dates';
import type { AppError } from '@/shared/lib/errors';
import { getPeriod, type Period, type PeriodView } from '@/shared/lib/period';
import { queryKeys } from '@/shared/lib/query-keys';
import { fetchEarnings } from '../api/earnings.api';
import { comparableEnd } from '../lib/compare';
import { summarize, totalBefore, type EarningsRow, type EarningsSummary } from '../lib/summarize';

interface UseEarningsInput {
  view: PeriodView;
  period: Period;
  timezone: string;
  now: Date;
}

interface Earnings {
  summary: UseQueryResult<EarningsSummary, AppError>;
  /** Lo ganado antes, hasta donde se puede comparar. null mientras carga o si falla. */
  previousTotal: number | null;
}

const rowsOf = ({ from, to }: Period, timezone: string) =>
  queryOptions<EarningsRow[], AppError>({
    queryKey: queryKeys.earnings.range(from, to),
    queryFn: () => fetchEarnings(daysToRange(from, to, timezone)),
  });

/** El resumen de un periodo y con qué compararlo. */
export function useEarnings({ view, period, timezone, now }: UseEarningsInput): Earnings {
  const { from, to } = period;
  const summary = useQuery({
    ...rowsOf(period, timezone),
    select: useCallback(
      (rows: EarningsRow[]) => summarize(rows, { from, to, timezone }),
      [from, to, timezone],
    ),
  });
  const previous = useQuery(rowsOf(getPeriod(view, period.previous), timezone));

  return {
    summary,
    previousTotal: previous.data
      ? totalBefore(previous.data, comparableEnd(view, period, now, timezone))
      : null,
  };
}
