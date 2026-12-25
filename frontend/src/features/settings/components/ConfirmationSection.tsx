import { useState } from 'react';
import type { Barber } from '@/features/barber/api/barber.api';
import { SettingsCard, SettingsRow } from '@/shared/ui/SettingsCard';
import { ConfirmationFormSheet } from './ConfirmationFormSheet';

/** Lo que verán los clientes en la confirmación de su cita. */
export function ConfirmationSection({ barber }: { barber: Barber }) {
  const [editing, setEditing] = useState(false);

  return (
    <SettingsCard title="Confirmación para clientes">
      <SettingsRow onClick={() => setEditing(true)}>
        <span className="min-w-0 break-words">
          <span className="block text-sm text-muted">Dirección</span>
          <span className="block">{barber.address || 'Sin dirección'}</span>{' '}
          <span className="mt-3 block text-sm text-muted">Nota</span>
          <span className="block">{barber.confirmation_note || 'Sin nota'}</span>
        </span>
      </SettingsRow>
      {editing && <ConfirmationFormSheet barber={barber} onClose={() => setEditing(false)} />}
    </SettingsCard>
  );
}
