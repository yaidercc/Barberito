import { Calendar } from 'lucide-react';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PageHeader } from '@/shared/ui/PageHeader';

export function CalendarPage() {
  return (
    <>
      <PageHeader title="Calendario" />
      <EmptyState icon={Calendar} message="Aquí verás tus citas por día, semana y mes." />
    </>
  );
}
