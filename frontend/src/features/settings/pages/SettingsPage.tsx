import { useState } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { BarberGate } from '@/features/barber/components/BarberGate';
import { ServicesSection } from '@/features/services/components/ServicesSection';
import { Button } from '@/shared/ui/Button';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ConfirmationSection } from '../components/ConfirmationSection';
import { ProfileSection } from '../components/ProfileSection';
import { SlotIntervalSection } from '../components/SlotIntervalSection';
import { WorkingHoursSection } from '../components/WorkingHoursSection';

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Ajustes" />
      <BarberGate>
        {(barber) => (
          <>
            <ServicesSection barberId={barber.id} />
            <WorkingHoursSection />
            <SlotIntervalSection barber={barber} />
            <ConfirmationSection barber={barber} />
            <ProfileSection barber={barber} />
          </>
        )}
      </BarberGate>
      <SignOutButton />
    </>
  );
}

/** Va aparte del perfil para poder salir aunque el perfil no cargue. */
function SignOutButton() {
  const { signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  async function handleClick() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <Button
      variant="secondary"
      className="w-full"
      loading={signingOut}
      onClick={() => void handleClick()}
    >
      Cerrar sesión
    </Button>
  );
}
