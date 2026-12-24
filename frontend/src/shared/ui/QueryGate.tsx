import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { AppError } from '@/shared/lib/errors';
import { ErrorState } from './ErrorState';
import { Spinner } from './Spinner';

interface QueryGateProps<T> {
  query: UseQueryResult<T, AppError>;
  children: (data: T) => ReactNode;
}

/**
 * Muestra la carga, el error con "Reintentar" o los datos.
 * Si ya había datos y falla una actualización, los deja a la vista.
 */
export function QueryGate<T>({ query, children }: QueryGateProps<T>) {
  if (query.data !== undefined) return children(query.data);
  if (query.isError) {
    return (
      <ErrorState
        message={query.error.message}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    );
  }
  return <Spinner />;
}
