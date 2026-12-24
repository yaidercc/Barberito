import { Outlet, ScrollRestoration } from 'react-router';
import { VoiceButton } from '@/features/voice/components/VoiceButton';
import { ToastProvider } from '@/shared/ui/ToastProvider';
import { TabBar } from './TabBar';

/** Marco del panel: la pantalla actual y la barra fija abajo. */
export function AppLayout() {
  return (
    <ToastProvider>
      {/* El espacio de abajo evita que la barra y el micrófono tapen el final del contenido. */}
      <main className="mx-auto max-w-3xl px-5 pt-6 pb-44">
        <Outlet />
      </main>
      <VoiceButton />
      <TabBar />
      <ScrollRestoration />
    </ToastProvider>
  );
}
