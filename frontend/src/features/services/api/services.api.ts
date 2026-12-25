import { unwrap } from '@/shared/lib/errors';
import { supabase } from '@/shared/lib/supabase';
import type { Tables } from '@/shared/types/database';

export type Service = Pick<Tables<'services'>, 'id' | 'name' | 'duration_min' | 'price' | 'color'>;

/** Un servicio en Ajustes, donde también se ven los desactivados. */
export type ManagedService = Service & Pick<Tables<'services'>, 'is_active'>;

export type ServiceValues = Omit<Service, 'id'>;

export async function fetchActiveServices(): Promise<Service[]> {
  return unwrap(
    await supabase
      .from('services')
      .select('id, name, duration_min, price, color')
      .eq('is_active', true)
      .order('name'),
  );
}

export async function fetchAllServices(): Promise<ManagedService[]> {
  return unwrap(
    await supabase
      .from('services')
      .select('id, name, duration_min, price, color, is_active')
      .order('name'),
  );
}

export async function createService(barberId: string, values: ServiceValues): Promise<void> {
  unwrap(await supabase.from('services').insert({ barber_id: barberId, ...values }));
}

/** Si no cambia ninguna fila, falla: `single` exige que vuelva una. */
export async function updateService(
  id: string,
  changes: Partial<ServiceValues & Pick<ManagedService, 'is_active'>>,
): Promise<void> {
  unwrap(await supabase.from('services').update(changes).eq('id', id).select('id').single());
}
