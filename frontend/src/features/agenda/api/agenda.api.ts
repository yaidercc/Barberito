import { unwrap } from '@/shared/lib/errors';
import type { Range } from '@/shared/lib/intervals';
import { supabase } from '@/shared/lib/supabase';
import type { AgendaData } from '../lib/build-agenda';
import { APPOINTMENT_SELECT } from './appointments.api';

/** Todo lo que hace falta para armar la agenda de un rango. */
export async function fetchAgenda({ start, end }: Range): Promise<AgendaData> {
  const [workingHours, appointments, timeOff] = await Promise.all([
    supabase.from('working_hours').select('weekday, start_time, end_time'),
    supabase
      .from('appointments')
      .select(APPOINTMENT_SELECT)
      .gte('starts_at', start.toISOString())
      .lt('starts_at', end.toISOString())
      .in('status', ['BOOKED', 'DONE'])
      .order('starts_at'),
    supabase
      .from('time_off')
      .select('id, starts_at, ends_at, reason')
      .lt('starts_at', end.toISOString())
      .gt('ends_at', start.toISOString())
      .order('starts_at'),
  ]);

  return {
    workingHours: unwrap(workingHours),
    appointments: unwrap(appointments),
    timeOff: unwrap(timeOff),
  };
}
