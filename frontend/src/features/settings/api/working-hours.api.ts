import type { WorkingHours } from '@/features/agenda/lib/agenda-types';
import { unwrap } from '@/shared/lib/errors';
import { supabase } from '@/shared/lib/supabase';

export async function fetchWorkingHours(): Promise<WorkingHours[]> {
  return unwrap(await supabase.from('working_hours').select('weekday, start_time, end_time'));
}

/** Reemplaza la semana completa: un día sin bloques queda cerrado. */
export async function replaceWorkingHours(week: WorkingHours[]): Promise<WorkingHours[]> {
  return unwrap(await supabase.rpc('replace_working_hours', { p_blocks: week }));
}
