import { unwrap } from '@/shared/lib/errors';
import { supabase } from '@/shared/lib/supabase';
import type { Tables } from '@/shared/types/database';

export type Service = Pick<Tables<'services'>, 'id' | 'name' | 'duration_min' | 'price' | 'color'>;

export async function fetchActiveServices(): Promise<Service[]> {
  return unwrap(
    await supabase
      .from('services')
      .select('id, name, duration_min, price, color')
      .eq('is_active', true)
      .order('name'),
  );
}
