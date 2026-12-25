import { unwrap } from '@/shared/lib/errors';
import type { Range } from '@/shared/lib/intervals';
import { supabase } from '@/shared/lib/supabase';
import type { EarningsRow } from '../lib/summarize';

/**
 * Citas hechas y no asistidas de un periodo. Se pide un periodo por consulta: la API entrega máximo
 * 1.000 filas y no avisa si recorta, y ahí faltaría plata.
 */
export async function fetchEarnings({ start, end }: Range): Promise<EarningsRow[]> {
  return unwrap(
    await supabase
      .from('appointments')
      .select('starts_at, price, status')
      .gte('starts_at', start.toISOString())
      .lt('starts_at', end.toISOString())
      .in('status', ['DONE', 'NO_SHOW']),
  );
}
