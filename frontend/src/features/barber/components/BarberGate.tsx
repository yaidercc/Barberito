import type { ReactNode } from 'react';
import { QueryGate } from '@/shared/ui/QueryGate';
import type { Barber } from '../api/barber.api';
import { useBarber } from '../hooks/useBarber';

/** Muestra el contenido cuando ya se conoce el perfil, que trae la zona horaria. */
export function BarberGate({ children }: { children: (barber: Barber) => ReactNode }) {
  return <QueryGate query={useBarber()}>{children}</QueryGate>;
}
