import { unwrap } from '@/shared/lib/errors';
import type { DateKey } from '@/shared/lib/dates';
import { supabase } from '@/shared/lib/supabase';
import type { Range } from '@/shared/lib/intervals';
import type { Appointment, AppointmentStatus } from '../lib/agenda-types';

/** Todas las consultas de citas traen los mismos datos. */
export const APPOINTMENT_SELECT =
  'id, starts_at, ends_at, price, status, notes, client:clients(id, name, phone), service:services(id, name, color)';

/** El cliente de una cita nueva: uno guardado, o los datos de uno por crear. */
export type ClientChoice = { id: string } | { name: string; phone: string };

export interface NewAppointment {
  client: ClientChoice;
  serviceId: string;
  startsAt: Date;
  notes: string;
  allowOutsideHours: boolean;
  /** Cómo se agendó: con el formulario o por voz. */
  source: 'PANEL' | 'VOICE';
}

/** El precio lo pone la base de datos, según el servicio. */
export interface CreatedAppointment {
  id: string;
  price: number;
}

export interface AppointmentMove {
  id: string;
  startsAt: Date;
  /** Solo si cambia: sin él, la cita conserva su duración y su precio. */
  serviceId?: string;
  notes: string;
  allowOutsideHours: boolean;
}

export interface SlotsQuery {
  serviceId: string;
  date: DateKey;
  /** Cita que se está moviendo, para que su propia hora cuente como libre. */
  movingId?: string;
}

/** Horas de inicio en las que cabe el servicio. */
export async function fetchSlots({ serviceId, date, movingId }: SlotsQuery): Promise<Date[]> {
  const slots = unwrap(
    await supabase.rpc('available_slots', {
      p_service_id: serviceId,
      p_date: date,
      p_exclude_appointment: movingId,
    }),
  );
  return slots.map((slot) => new Date(slot.starts_at));
}

export async function createAppointment(input: NewAppointment): Promise<CreatedAppointment> {
  const client =
    'id' in input.client
      ? { p_client_id: input.client.id }
      : { p_client_name: input.client.name, p_client_phone: input.client.phone };

  const appointment = unwrap(
    await supabase.rpc('create_appointment', {
      ...client,
      p_service_id: input.serviceId,
      p_starts_at: input.startsAt.toISOString(),
      p_notes: input.notes,
      p_allow_outside_hours: input.allowOutsideHours,
      p_source: input.source,
    }),
  );
  return { id: appointment.id, price: appointment.price };
}

export async function rescheduleAppointment(input: AppointmentMove): Promise<void> {
  unwrap(
    await supabase.rpc('reschedule_appointment', {
      p_id: input.id,
      p_starts_at: input.startsAt.toISOString(),
      p_service_id: input.serviceId,
      p_notes: input.notes,
      p_allow_outside_hours: input.allowOutsideHours,
    }),
  );
}

export async function setAppointmentStatus(id: string, status: AppointmentStatus): Promise<void> {
  unwrap(await supabase.rpc('set_appointment_status', { p_id: id, p_status: status }));
}

/** Citas agendadas que se cruzan con un rango. */
export async function fetchBookedWithin({ start, end }: Range): Promise<Appointment[]> {
  return unwrap(
    await supabase
      .from('appointments')
      .select(APPOINTMENT_SELECT)
      .eq('status', 'BOOKED')
      .lt('starts_at', end.toISOString())
      .gt('ends_at', start.toISOString())
      .order('starts_at'),
  );
}
