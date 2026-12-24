import { unwrap } from '@/shared/lib/errors';
import type { Range } from '@/shared/lib/intervals';
import { supabase } from '@/shared/lib/supabase';

export interface NewTimeOff extends Range {
  barberId: string;
  reason: string | null;
}

export async function createTimeOff({ barberId, start, end, reason }: NewTimeOff): Promise<void> {
  unwrap(
    await supabase.from('time_off').insert({
      barber_id: barberId,
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      reason,
    }),
  );
}

export async function deleteTimeOff(id: string): Promise<void> {
  unwrap(await supabase.from('time_off').delete().eq('id', id));
}
