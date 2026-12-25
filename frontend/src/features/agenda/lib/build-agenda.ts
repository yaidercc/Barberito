import { daysToRange, eachDay, isoWeekday, zonedToDate, type DateKey } from '@/shared/lib/dates';
import { clip, mergeTouching, minutesBetween, overlaps, subtract } from '@/shared/lib/intervals';
import type {
  AgendaDay,
  AgendaItem,
  Appointment,
  AppointmentItem,
  FreeItem,
  TimeOff,
  TimeOffItem,
  WorkingHours,
} from './agenda-types';

/** Un hueco más corto no sirve para nada: no se muestra. */
const MIN_FREE_MINUTES = 5;

export interface AgendaData {
  workingHours: WorkingHours[];
  /** Citas BOOKED y DONE: las que ocupan horario. */
  appointments: Appointment[];
  timeOff: TimeOff[];
}

interface BuildAgendaInput extends AgendaData {
  from: DateKey;
  to: DateKey;
  timezone: string;
  now: Date;
}

/**
 * Arma la línea de tiempo de cada día: citas, bloqueos y huecos libres.
 *   1. Las citas salen siempre, aunque estén fuera de horario.
 *   2. Los bloqueos se recortan al horario laboral y a lo que no ocupa una cita.
 *   3. Lo que queda del horario laboral está libre.
 */
export function buildAgenda({
  from,
  to,
  timezone,
  workingHours,
  appointments,
  timeOff,
  now,
}: BuildAgendaInput): AgendaDay[] {
  const allAppointments = appointments.map<AppointmentItem>((appointment) => ({
    type: 'appointment',
    start: new Date(appointment.starts_at),
    end: new Date(appointment.ends_at),
    appointment,
  }));

  return eachDay(from, to).map((date) => {
    const day = daysToRange(date, date, timezone);
    const workingBlocks = mergeTouching(
      workingHours
        .filter((block) => block.weekday === isoWeekday(date))
        .map((block) => ({
          start: zonedToDate(date, block.start_time, timezone),
          end: zonedToDate(date, block.end_time, timezone),
        })),
    );

    const booked = allAppointments.filter(({ start }) => start >= day.start && start < day.end);

    const blocked: TimeOffItem[] = [];
    for (const item of timeOff) {
      const range = { start: new Date(item.starts_at), end: new Date(item.ends_at) };
      const pieces = workingBlocks.flatMap((block) => {
        const inside = clip(range, block);
        // Los bloqueos también se pueden cruzar entre sí: gana el primero.
        return inside ? subtract(inside, [...allAppointments, ...blocked]) : [];
      });
      blocked.push(
        ...pieces.map((piece) => ({ ...piece, type: 'timeOff' as const, timeOff: item })),
      );
    }

    const free = workingBlocks
      .flatMap((block) => subtract(block, [...allAppointments, ...blocked]))
      .filter(isUseful);

    const items: AgendaItem[] = [
      ...booked,
      ...blocked,
      ...free.flatMap((range) => splitAtNow(range, now)),
    ];
    items.sort((a, b) => a.start.getTime() - b.start.getTime());

    return {
      date,
      hasSchedule: workingHours.length > 0,
      workingBlocks,
      items,
      summary: {
        appointments: booked.length,
        freeMinutes: sum(free.map(minutesBetween)),
        bookedMinutes: sum(booked.map(minutesBetween)),
        earned: sum(
          booked
            .filter(({ appointment }) => appointment.status === 'DONE')
            .map(({ appointment }) => appointment.price),
        ),
      },
    };
  });
}

/** La cita BOOKED en curso o, si no hay, la siguiente. */
export function findCurrentAppointment(
  items: AgendaItem[],
  now: Date,
): AppointmentItem | undefined {
  // Van en orden: la primera que no ha terminado es la que está en curso o la que sigue.
  return bookedItems(items).find(({ end }) => end > now);
}

/** La próxima cita BOOKED que todavía no empieza. */
export function findNextAppointment(items: AgendaItem[], now: Date): AppointmentItem | undefined {
  return bookedItems(items).find(({ start }) => start >= now);
}

function bookedItems(items: AgendaItem[]): AppointmentItem[] {
  return items.filter(
    (item): item is AppointmentItem =>
      item.type === 'appointment' && item.appointment.status === 'BOOKED',
  );
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

function isUseful(range: { start: Date; end: Date }): boolean {
  return minutesBetween(range) >= MIN_FREE_MINUTES;
}

/** Un hueco en curso se parte en dos: lo que ya pasó y lo que todavía se puede agendar. */
function splitAtNow(range: { start: Date; end: Date }, now: Date): FreeItem[] {
  const pieces = overlaps(range, { start: now, end: now })
    ? [
        { start: range.start, end: now },
        { start: now, end: range.end },
      ]
    : [range];
  return pieces
    .filter(isUseful)
    .map((piece) => ({ ...piece, type: 'free', isPast: piece.end <= now }));
}
