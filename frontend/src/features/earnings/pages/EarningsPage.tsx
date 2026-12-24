import { ChartNoAxesColumn } from 'lucide-react';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PageHeader } from '@/shared/ui/PageHeader';

export function EarningsPage() {
  return (
    <>
      <PageHeader title="Ganancias" />
      <EmptyState icon={ChartNoAxesColumn} message="Aquí verás cuánto has ganado." />
    </>
  );
}
