import type { DateKey } from '@/shared/lib/dates';
import type { Range } from '@/shared/lib/intervals';
import type { Appointment, TimeOff } from './agenda-types';

/** Panel abierto sobre Hoy o el Calendario. */
export type AgendaSheet =
  /** `within`: hueco que se tocó. La primera hora libre dentro de él queda sugerida. */
  | { type: 'book'; date: DateKey; within?: Range }
  | { type: 'appointment'; appointment: Appointment }
  | { type: 'move'; appointment: Appointment }
  | { type: 'block'; date: DateKey }
  | { type: 'timeOff'; timeOff: TimeOff };

export type OpenSheet = (sheet: AgendaSheet) => void;
