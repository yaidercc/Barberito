import type { AgendaDay, Appointment } from '@/features/agenda/lib/agenda-types';
import { overlaps } from '@/shared/lib/intervals';

export type SlotCheck =
  | { status: 'free' }
  | { status: 'past' }
  | { status: 'appointment'; appointment: Appointment }
  | { status: 'timeOff' }
  | { status: 'outsideHours' };

const MINUTE_MS = 60_000;
/** El mismo margen que da create_appointment: agendar a quien acaba de llegar. */
const PAST_MARGIN_MS = 5 * MINUTE_MS;

/**
 * Dice si una cita cabe en un día ya armado. Es una vista previa: al guardar, la base de datos
 * vuelve a revisar todo.
 */
export function checkSlot(day: AgendaDay, start: Date, durationMin: number, now: Date): SlotCheck {
  if (start.getTime() < now.getTime() - PAST_MARGIN_MS) return { status: 'past' };

  const range = { start, end: new Date(start.getTime() + durationMin * MINUTE_MS) };
  const crossed = day.items.filter((item) => overlaps(item, range));

  const booked = crossed.find((item) => item.type === 'appointment');
  if (booked) return { status: 'appointment', appointment: booked.appointment };
  if (crossed.some((item) => item.type === 'timeOff')) return { status: 'timeOff' };

  const isInside = day.workingBlocks.some(
    (block) => range.start >= block.start && range.end <= block.end,
  );
  return { status: isInside ? 'free' : 'outsideHours' };
}

/** Las horas libres más cercanas a la pedida, en orden. */
export function nearestSlots(slots: Date[], wanted: Date, count = 3): Date[] {
  const distance = (slot: Date) => Math.abs(slot.getTime() - wanted.getTime());
  return [...slots]
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, count)
    .sort((a, b) => a.getTime() - b.getTime());
}
