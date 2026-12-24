import { useState } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useBarber } from '@/features/barber/hooks/useBarber';
import { Button } from '@/shared/ui/Button';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Spinner } from '@/shared/ui/Spinner';

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Ajustes" />
      <Profile />
      <SignOutButton />
    </>
  );
}

function Profile() {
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
    <div className="mb-6 rounded-2xl bg-card p-5">
      <p className="text-lg font-semibold">{barber.data.name}</p>
      <p className="text-muted">{barber.data.shop_name}</p>
    </div>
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
