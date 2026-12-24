import { es } from 'date-fns/locale';
import { formatInTimeZone } from 'date-fns-tz';

/** Fecha para encabezados, en la zona horaria del barbero: "Martes, 22 de diciembre". */
export function formatLongDate(date: Date, timeZone: string): string {
  const text = formatInTimeZone(date, timeZone, "EEEE, d 'de' MMMM", { locale: es });
  return text.charAt(0).toUpperCase() + text.slice(1);
}
