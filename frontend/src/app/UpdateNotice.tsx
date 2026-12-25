import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Registra el service worker (lo que permite abrir la app sin internet) y avisa si hay una versión
 * nueva. No recarga sola: podría perderse una cita a medio llenar.
 */
export function UpdateNotice() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>();
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: (_url, current) => setRegistration(current) });

  // Instalada, la app puede pasar días abierta sin recargar: se busca una versión al volver a ella.
  useEffect(() => {
    if (!registration) return;
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      // Sin internet falla, y se vuelve a intentar la próxima vez.
      registration.update().catch(() => {});
    };
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [registration]);

  return (
    // Como los avisos: encima de la barra, y a la derecha deja libre el micrófono.
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-10 mx-auto max-w-3xl pr-24 pl-4"
    >
      {needRefresh && (
        <div className="pointer-events-auto flex min-h-14 items-center justify-between gap-3 rounded-xl bg-cream py-1 pr-1 pl-4 text-ink shadow-lg">
          <span className="py-2">Hay una versión nueva</span>
          <button
            type="button"
            className="min-h-12 shrink-0 px-3 font-semibold text-red-ink"
            onClick={() => void updateServiceWorker()}
          >
            Actualizar
          </button>
        </div>
      )}
    </div>
  );
}
