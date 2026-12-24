import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createQueryClient } from '@/shared/lib/query-client';
import { ToastProvider } from '@/shared/ui/ToastProvider';

/** Dibuja un componente con la caché de datos y los avisos que tiene dentro del panel. */
export function renderWithProviders(children: ReactNode) {
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>,
  );
}
