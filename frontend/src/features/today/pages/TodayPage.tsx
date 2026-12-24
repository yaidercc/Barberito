import { Scissors } from 'lucide-react';
import { useBarber } from '@/features/barber/hooks/useBarber';
import { formatLongDate, toDateKey } from '@/shared/lib/dates';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Spinner } from '@/shared/ui/Spinner';

export function TodayPage() {
  const barber = useBarber();

  if (barber.isPending) return <Spinner />;
  if (barber.isError) {
    return (
      <ErrorState
        message={barber.error.message}
        onRetry={() => void barber.refetch()}
        retrying={barber.isFetching}
      />
    );
  }

  return (
    <>
      <PageHeader
        title="Hoy"
        eyebrow={formatLongDate(toDateKey(new Date(), barber.data.timezone))}
      />
      <EmptyState icon={Scissors} message="Aquí verás tus citas del día." />
    </>
  );
}
