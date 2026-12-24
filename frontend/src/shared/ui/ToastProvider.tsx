import { useEffect, useState, type ReactNode } from 'react';
import { ToastContext, type ToastOptions } from '@/shared/hooks/useToast';

const DURATION_MS = 8_000;

/** Avisos breves encima de la barra, uno a la vez. A la derecha dejan libre el micrófono. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastOptions | null>(null);

  // Cada aviso es un objeto nuevo, así que el tiempo vuelve a empezar aunque el texto se repita.
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={setToast}>
      {children}
      {/* La región existe siempre: así los lectores de pantalla anuncian el texto al aparecer. */}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-20 mx-auto max-w-3xl pr-24 pl-4"
      >
        {toast && (
          <div className="pointer-events-auto flex min-h-14 items-center justify-between gap-3 rounded-xl bg-cream py-1 pr-1 pl-4 text-ink shadow-lg">
            <span className="py-2">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className="min-h-12 shrink-0 px-3 font-semibold text-red-ink"
                onClick={() => {
                  setToast(null);
                  toast.action?.onClick();
                }}
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  );
}
