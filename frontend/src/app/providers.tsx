import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { AuthProvider } from '@/features/auth/context/AuthProvider';
import { createQueryClient } from '@/shared/lib/query-client';
import { BarberStripe } from '@/shared/ui/BarberStripe';

/** Lo que necesita toda la app. La franja va aquí para que salga en todas las pantallas. */
export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <BarberStripe />
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}
