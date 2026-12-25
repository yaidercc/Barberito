import { useId } from 'react';
import { zonedToDate } from '@/shared/lib/dates';
import { buildConfirmationText, type ConfirmationData } from '../lib/confirmation-text';

type ConfirmationPreviewProps = Pick<ConfirmationData, 'shopName' | 'note' | 'timezone'>;

/** El texto de una cita inventada, como se ve en WhatsApp. */
export function ConfirmationPreview(props: ConfirmationPreviewProps) {
  const captionId = useId();
  const text = buildConfirmationText({
    ...props,
    clientName: 'Carlos Gómez',
    serviceName: 'Corte + barba',
    price: 35000,
    startsAt: zonedToDate('2026-12-26', '16:00', props.timezone),
  });

  return (
    <figure aria-labelledby={captionId}>
      <figcaption id={captionId} className="mb-1.5 text-sm font-medium text-muted">
        Ejemplo de lo que recibe el cliente
      </figcaption>
      <p className="rounded-xl bg-card-2 px-4 py-3 break-words whitespace-pre-wrap">
        {/* Con el grupo, split deja lo que va entre asteriscos en las posiciones impares. */}
        {text
          .split(/\*([^*\n]+)\*/)
          .map((part, index) => (index % 2 ? <strong key={index}>{part}</strong> : part))}
      </p>
    </figure>
  );
}
