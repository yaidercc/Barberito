import { unwrap } from '@/shared/lib/errors';
import { supabase } from '@/shared/lib/supabase';
import type { Tables, TablesUpdate } from '@/shared/types/database';

export type Barber = Pick<
  Tables<'barbers'>,
  'id' | 'name' | 'shop_name' | 'timezone' | 'slot_interval_min' | 'address' | 'confirmation_note'
>;

/** Lo que el barbero puede cambiar de su perfil. La base rechaza cualquier otra columna. */
export type BarberChanges = Pick<
  TablesUpdate<'barbers'>,
  'name' | 'shop_name' | 'slot_interval_min' | 'address' | 'confirmation_note'
>;

const BARBER_SELECT =
  'id, name, shop_name, timezone, slot_interval_min, address, confirmation_note';

/** Perfil del barbero de la sesión. RLS solo deja ver el propio, por eso no hace falta filtrar. */
export async function fetchBarber(): Promise<Barber> {
  return unwrap(await supabase.from('barbers').select(BARBER_SELECT).single());
}

/** Guarda y devuelve el perfil como quedó. Si no cambió ninguna fila, falla. */
export async function updateBarber(id: string, changes: BarberChanges): Promise<Barber> {
  return unwrap(
    await supabase.from('barbers').update(changes).eq('id', id).select(BARBER_SELECT).single(),
  );
}
