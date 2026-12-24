import { describe, expect, it } from 'vitest';
import { buildAgenda } from '@/features/agenda/lib/build-agenda';
import { at, makeAppointment, makeTimeOff, MONDAY, TIMEZONE, workingHours } from '@/test/agenda';
import { checkSlot, nearestSlots } from './check-slot';

const now = at('14:00');
const appointment = makeAppointment('16:00', '16:30');
const [day] = buildAgenda({
  from: MONDAY,
  to: MONDAY,
  timezone: TIMEZONE,
  now,
  workingHours,
  appointments: [appointment],
  timeOff: [makeTimeOff('17:00', '18:00')],
});
const check = (time: string, minutes = 30) => checkSlot(day!, at(time), minutes, now);

describe('checkSlot', () => {
  it.each(['15:00', '15:30', '16:30', '18:30', '15:10'])('las %s están libres', (time) => {
    expect(check(time)).toEqual({ status: 'free' });
  });

  it.each(['16:00', '15:45', '16:29'])('las %s se cruzan con la cita', (time) => {
    expect(check(time)).toEqual({ status: 'appointment', appointment });
  });

  it('depende de lo que dure el servicio', () => {
    expect(check('15:30', 45).status).toBe('appointment');
    expect(check('16:30', 45).status).toBe('timeOff');
  });

  it('reconoce un bloqueo', () => {
    expect(check('17:30').status).toBe('timeOff');
  });

  it.each(['19:00', '18:45', '08:00', '12:15'])('las %s no caben en el horario', (time) => {
    // A las 2 p. m., la mañana ya pasó: se revisa antes de abrir.
    expect(checkSlot(day!, at(time), 30, at('07:00')).status).toBe('outsideHours');
  });

  it('una hora pasada, con 5 minutos de margen', () => {
    expect(check('13:54').status).toBe('past');
    expect(check('13:55').status).toBe('free');
  });
});

describe('nearestSlots', () => {
  const slots = ['10:00', '15:00', '15:30', '16:30', '18:30'].map((time) => at(time));

  it('da las 3 más cercanas, en orden de hora', () => {
    expect(nearestSlots(slots, at('16:00'))).toEqual([at('15:00'), at('15:30'), at('16:30')]);
    expect(nearestSlots(slots, at('19:00'))).toEqual([at('15:30'), at('16:30'), at('18:30')]);
  });

  it('da menos si no hay más', () => {
    expect(nearestSlots([], at('16:00'))).toEqual([]);
  });
});
