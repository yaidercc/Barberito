import type { Appointment, TimeOff, WorkingHours } from '@/features/agenda/lib/agenda-types';
import type { Barber } from '@/features/barber/api/barber.api';
import { zonedToDate } from '@/shared/lib/dates';

/** Datos de ejemplo para los tests. El barbero trabaja de lunes a sábado con almuerzo. */

export const TIMEZONE = 'America/Bogota';
export const MONDAY = '2026-11-16';

export const barber: Barber = {
  id: 'barber-1',
  name: 'Juan Pérez',
  shop_name: 'Barbería Cabrera',
  timezone: TIMEZONE,
  slot_interval_min: 15,
  address: 'Calle 10 # 43-20, Medellín',
  confirmation_note: 'Llega 5 minutos antes.',
};

export const workingHours: WorkingHours[] = [1, 2, 3, 4, 5, 6].flatMap((weekday) => [
  { weekday, start_time: '10:00:00', end_time: '12:30:00' },
  { weekday, start_time: '13:30:00', end_time: '19:00:00' },
]);

/** Momento exacto de una hora de Bogotá, por defecto del lunes de los tests. */
export const at = (time: string, day = MONDAY) => zonedToDate(day, time, TIMEZONE);

export function makeAppointment(
  start: string,
  end: string,
  { day = MONDAY, ...overrides }: Partial<Appointment> & { day?: string } = {},
): Appointment {
  return {
    id: `cita-${day}-${start}`,
    starts_at: at(start, day).toISOString(),
    ends_at: at(end, day).toISOString(),
    price: 25000,
    status: 'BOOKED',
    notes: null,
    client: { id: 'client-1', name: 'Juan Pérez', phone: '+573001234567' },
    service: { id: 'service-1', name: 'Corte', color: 'red' },
    ...overrides,
  };
}

export function makeTimeOff(start: string, end: string, day = MONDAY): TimeOff {
  return {
    id: `bloqueo-${start}`,
    starts_at: at(start, day).toISOString(),
    ends_at: at(end, day).toISOString(),
    reason: 'Cita médica',
  };
}
