import { unwrap } from '@/shared/lib/errors';
import { supabase } from '@/shared/lib/supabase';
import type { Tables } from '@/shared/types/database';

export type Barber = Pick<
  Tables<'barbers'>,
  'id' | 'name' | 'shop_name' | 'timezone' | 'slot_interval_min'
>;

/** Perfil del barbero de la sesión. RLS solo deja ver el propio, por eso no hace falta filtrar. */
export async function fetchBarber(): Promise<Barber> {
  return unwrap(
    await supabase
      .from('barbers')
      .select('id, name, shop_name, timezone, slot_interval_min')
      .single(),
  );
}
