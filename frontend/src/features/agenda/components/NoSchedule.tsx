import { Clock } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/shared/ui/EmptyState';

/** Cuenta sin horario en ningún día: no es que hoy no trabaje, es que falta configurarlo. */
export function NoSchedule() {
  return (
    <>
      <EmptyState
        icon={Clock}
        message="Todavía no tienes horario. Agrégalo en Ajustes para ver tus horas libres."
      />
      <Link
        to="/app/ajustes"
        className="flex min-h-12 items-center justify-center font-semibold text-gold underline"
      >
        Ir a Ajustes
      </Link>
    </>
  );
}
