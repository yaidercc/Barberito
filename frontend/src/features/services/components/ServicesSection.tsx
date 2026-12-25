import { Plus } from 'lucide-react';
import { useState } from 'react';
import { formatDuration } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button';
import { QueryGate } from '@/shared/ui/QueryGate';
import { SettingsCard, SettingsRow } from '@/shared/ui/SettingsCard';
import type { ManagedService } from '../api/services.api';
import { useAllServices } from '../hooks/useAllServices';
import { serviceColor } from '../lib/service-color';
import { ServiceFormSheet } from './ServiceFormSheet';

/** Lista de servicios en Ajustes. Tocar uno lo edita. */
export function ServicesSection({ barberId }: { barberId: string }) {
  const services = useAllServices();
  const [editing, setEditing] = useState<ManagedService | 'new' | null>(null);

  return (
    <SettingsCard
      title="Servicios y precios"
      action={
        // Sin la lista no se sabe qué nombres están usados.
        services.data && (
          <Button variant="secondary" onClick={() => setEditing('new')}>
            <Plus aria-hidden="true" className="size-5" />
            Agregar
          </Button>
        )
      }
    >
      <QueryGate query={services}>
        {(all) => {
          const inactive = all.filter((service) => !service.is_active);
          return (
            <>
              {all.length === 0 && (
                <p className="p-5 text-muted">
                  Todavía no tienes servicios. Agrega el primero para poder agendar.
                </p>
              )}
              <ServiceList
                label="Servicios activos"
                services={all.filter((service) => service.is_active)}
                onEdit={setEditing}
              />
              {inactive.length > 0 && (
                <>
                  <h3 className="border-t border-line px-5 pt-4 text-sm text-muted">
                    Desactivados
                  </h3>
                  <ServiceList
                    label="Servicios desactivados"
                    services={inactive}
                    onEdit={setEditing}
                  />
                </>
              )}
              {editing && (
                <ServiceFormSheet
                  barberId={barberId}
                  service={editing === 'new' ? undefined : editing}
                  services={all}
                  onClose={() => setEditing(null)}
                />
              )}
            </>
          );
        }}
      </QueryGate>
    </SettingsCard>
  );
}

interface ServiceListProps {
  label: string;
  services: ManagedService[];
  onEdit: (service: ManagedService) => void;
}

function ServiceList({ label, services, onEdit }: ServiceListProps) {
  if (services.length === 0) return null;
  return (
    <ul aria-label={label} className="divide-y divide-line">
      {services.map((service) => (
        <li key={service.id}>
          <SettingsRow onClick={() => onEdit(service)}>
            <span
              aria-hidden="true"
              className="size-3 shrink-0 rounded-sm"
              style={serviceColor(service.color)}
            />
            <span
              className={`min-w-0 flex-1 font-semibold break-words ${service.is_active ? '' : 'text-muted'}`}
            >
              {service.name}
            </span>{' '}
            <span className="shrink-0 text-sm text-muted">
              {formatDuration(service.duration_min)}
            </span>{' '}
            <span className="shrink-0 font-semibold">{formatMoney(service.price)}</span>
          </SettingsRow>
        </li>
      ))}
    </ul>
  );
}
