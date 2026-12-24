import { X } from 'lucide-react';
import { useId, useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { IconButton } from './IconButton';

interface SheetProps {
  title: string;
  onClose: () => void;
  /** Hay algo escrito sin guardar: tocar afuera no lo cierra. */
  dirty?: boolean;
  children: ReactNode;
}

/**
 * Panel que sube desde abajo. Está abierto mientras esté montado.
 * Usa <dialog>: el navegador atrapa el foco, lo devuelve al cerrar y maneja Esc.
 */
export function Sheet({ title, onClose, dirty = false, children }: SheetProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    // close() antes de quitarlo de la página: así el foco vuelve a donde estaba.
    return () => element?.close();
  }, []);

  // El fondo oscuro es parte de <dialog>; el contenido está en el div de adentro.
  const isOutside = (event: MouseEvent) => event.target === event.currentTarget;

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-xl rounded-t-3xl bg-card text-cream backdrop:bg-black/60"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // El navegador también puede cerrarlo por su cuenta, por ejemplo con el botón atrás.
      onClose={() => {
        if (dialog.current && !dialog.current.open) onClose();
      }}
      onPointerDown={(event) => {
        pressedOutside.current = isOutside(event);
      }}
      onClick={(event) => {
        // Solo si el toque empezó afuera: seleccionar texto puede terminar afuera sin querer.
        if (isOutside(event) && pressedOutside.current && !dirty) onClose();
      }}
    >
      <div className="px-5 pt-4 pb-8">
        <header className="mb-4 flex items-center justify-between gap-4">
          <h2 id={titleId} className="font-display text-3xl tracking-wide">
            {title}
          </h2>
          <IconButton icon={X} label="Cerrar" onClick={onClose} />
        </header>
        {children}
      </div>
    </dialog>
  );
}
