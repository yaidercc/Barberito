import { formatFullDate, formatTime, toDateKey } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';

/** Lo que dice la confirmación. Sin teléfono ni notas de la cita: así no pueden salir en el texto. */
export interface ConfirmationData {
  shopName: string;
  /** Nota de Ajustes. Vacía: se omite. */
  note: string;
  clientName: string;
  serviceName: string;
  /** El de la cita, no el del servicio, que puede haber cambiado. */
  price: number;
  startsAt: Date;
  timezone: string;
}

/** Texto para pegar en el chat del cliente. WhatsApp pone en negrita lo que va entre asteriscos. */
export function buildConfirmationText(data: ConfirmationData): string {
  const { shopName, clientName, serviceName, price, startsAt, timezone } = data;
  const note = data.note.trim();
  return [
    `¡Hola ${firstName(clientName)}! 💈`,
    `Tu cita en *${shopName}* quedó agendada:`,
    '',
    `📅 *${formatFullDate(toDateKey(startsAt, timezone))}*`,
    `🕓 *${formatTime(startsAt, timezone)}*`,
    `✂️ ${serviceName} · ${formatMoney(price)}`,
    ...(note ? ['', note] : []),
  ].join('\n');
}

/** "carlos andrés gómez" → "Carlos" */
function firstName(name: string): string {
  const [first = ''] = name.trim().split(/\s+/);
  return first.charAt(0).toLocaleUpperCase('es') + first.slice(1);
}
