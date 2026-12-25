import { Mic } from 'lucide-react';
import { useState } from 'react';
import { useBarber } from '@/features/barber/hooks/useBarber';
import { ManualCopy } from '@/features/confirmation/components/ManualCopy';
import { Sheet } from '@/shared/ui/Sheet';
import { VoiceSheet } from './VoiceSheet';

/** El micrófono, fijo encima de la barra en todas las pantallas. */
export function VoiceButton() {
  const { data: barber } = useBarber();
  const [open, setOpen] = useState(false);
  const [textToCopy, setTextToCopy] = useState<string | null>(null);
  // Sin el perfil no se conoce la zona horaria. La pantalla ya muestra la carga o el error.
  if (!barber) return null;

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-22 z-10 mx-auto flex max-w-3xl justify-end px-4">
        <button
          type="button"
          aria-label="Agendar por voz"
          onClick={() => setOpen(true)}
          className="pointer-events-auto flex size-16 items-center justify-center rounded-full bg-red text-white shadow-lg shadow-black/50"
        >
          <Mic aria-hidden="true" className="size-7" />
        </button>
      </div>
      {open && (
        <VoiceSheet barber={barber} onClose={() => setOpen(false)} onCopyFailed={setTextToCopy} />
      )}
      {textToCopy !== null && (
        <Sheet title="Confirmación" onClose={() => setTextToCopy(null)}>
          <ManualCopy text={textToCopy} />
        </Sheet>
      )}
    </>
  );
}
