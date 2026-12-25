import type { DateKey } from '@/shared/lib/dates';
import type { Range } from '@/shared/lib/intervals';
import type { Tables } from '@/shared/types/database';

export type AppointmentStatus = Tables<'appointments'>['status'];

export type WorkingHours = Pick<Tables<'working_hours'>, 'weekday' | 'start_time' | 'end_time'>;

export type TimeOff = Pick<Tables<'time_off'>, 'id' | 'starts_at' | 'ends_at' | 'reason'>;

/** Una cita con lo que se muestra de su cliente y su servicio. */
export type Appointment = Pick<
  Tables<'appointments'>,
  'id' | 'starts_at' | 'ends_at' | 'price' | 'status' | 'notes'
> & {
  client: Pick<Tables<'clients'>, 'id' | 'name' | 'phone'>;
  service: Pick<Tables<'services'>, 'id' | 'name' | 'color'>;
};

export type AppointmentItem = Range & { type: 'appointment'; appointment: Appointment };
export type FreeItem = Range & { type: 'free'; isPast: boolean };
export type TimeOffItem = Range & { type: 'timeOff'; timeOff: TimeOff };
export type AgendaItem = AppointmentItem | FreeItem | TimeOffItem;

export interface AgendaDay {
  date: DateKey;
  /** Hay horario al menos un día de la semana. Una cuenta nueva no lo tiene. */
  hasSchedule: boolean;
  /** Horario laboral del día. Vacío si está cerrado. */
  workingBlocks: Range[];
  /** Ordenados por hora y sin cruzarse. */
  items: AgendaItem[];
  summary: {
    appointments: number;
    freeMinutes: number;
    bookedMinutes: number;
    /** Suma de las citas DONE. */
    earned: number;
  };
}
