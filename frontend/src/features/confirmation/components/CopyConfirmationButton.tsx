import { useState, type ComponentProps } from 'react';
import { Button } from '@/shared/ui/Button';
import { buildConfirmationText, type ConfirmationData } from '../lib/confirmation-text';
import { copyText } from '../lib/copy-text';
import { ManualCopy } from './ManualCopy';

interface CopyConfirmationButtonProps extends Pick<
  ComponentProps<typeof Button>,
  'variant' | 'autoFocus'
> {
  data: ConfirmationData;
}

/** Copia la confirmación. El resultado sale debajo: un aviso quedaría tapado por el panel. */
export function CopyConfirmationButton({ data, ...props }: CopyConfirmationButtonProps) {
  const [copied, setCopied] = useState<boolean | null>(null);
  const text = buildConfirmationText(data);

  return (
    <div>
      <Button
        className="w-full"
        onClick={() => void copyText(text).then((done) => setCopied(done))}
        {...props}
      >
        Copiar confirmación
      </Button>
      {/* La región existe siempre: así los lectores de pantalla anuncian el texto al aparecer. */}
      <div role="status">
        {copied && <p className="pt-2 text-center font-semibold text-ok">Copiado</p>}
      </div>
      {copied === false && (
        <div className="pt-3">
          <ManualCopy text={text} />
        </div>
      )}
    </div>
  );
}
