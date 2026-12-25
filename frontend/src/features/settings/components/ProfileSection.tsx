import { useState } from 'react';
import type { Barber } from '@/features/barber/api/barber.api';
import { SettingsCard, SettingsRow } from '@/shared/ui/SettingsCard';
import { ProfileFormSheet } from './ProfileFormSheet';

export function ProfileSection({ barber }: { barber: Barber }) {
  const [editing, setEditing] = useState(false);

  return (
    <SettingsCard title="Perfil">
      <SettingsRow onClick={() => setEditing(true)}>
        <span className="min-w-0 break-words">
          <span className="block text-lg font-semibold">{barber.name}</span>{' '}
          <span className="block text-muted">{barber.shop_name}</span>
        </span>
      </SettingsRow>
      {editing && <ProfileFormSheet barber={barber} onClose={() => setEditing(false)} />}
    </SettingsCard>
  );
}
