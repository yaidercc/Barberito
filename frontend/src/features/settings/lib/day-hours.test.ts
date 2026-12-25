import { describe, expect, it } from 'vitest';
import { workingHours } from '@/test/agenda';
import {
  formatSpan,
  replaceDays,
  toBlocks,
  toDayHours,
  validateDayHours,
  type DayHours,
} from './day-hours';

const block = (start_time: string, end_time: string, weekday = 1) => ({
  weekday,
  start_time,
  end_time,
});
const LUNCH_DAY: DayHours = {
  open: '10:00',
  close: '19:00',
  breaks: [{ start: '12:30', end: '13:30' }],
};

describe('de bloques a horario', () => {
  it('el espacio entre dos bloques es el almuerzo', () => {
    expect(toDayHours(workingHours, 1)).toEqual(LUNCH_DAY);
  });

  it('un día sin bloques está cerrado', () => {
    expect(toDayHours(workingHours, 7)).toBeNull();
  });

  it('dos bloques que se tocan son uno solo', () => {
    const week = [block('10:00:00', '12:00:00'), block('12:00:00', '14:00:00')];
    expect(toDayHours(week, 1)).toEqual({ open: '10:00', close: '14:00', breaks: [] });
  });

  it('no pierde descansos si hay tres bloques, aunque vengan en desorden', () => {
    const week = [
      block('16:00:00', '19:00:00'),
      block('08:00:00', '10:00:00'),
      block('11:00:00', '15:00:00'),
    ];
    const hours = toDayHours(week, 1);
    expect(hours?.breaks).toEqual([
      { start: '10:00', end: '11:00' },
      { start: '15:00', end: '16:00' },
    ]);
    expect(toBlocks(1, hours!)).toEqual([
      block('08:00', '10:00'),
      block('11:00', '15:00'),
      block('16:00', '19:00'),
    ]);
  });
});

describe('de horario a bloques', () => {
  it('con almuerzo son dos bloques y sin almuerzo es uno', () => {
    expect(toBlocks(1, LUNCH_DAY)).toEqual([block('10:00', '12:30'), block('13:30', '19:00')]);
    expect(toBlocks(1, { ...LUNCH_DAY, breaks: [] })).toEqual([block('10:00', '19:00')]);
  });

  it('cerrar a medianoche es el final del mismo día, y se vuelve a leer igual', () => {
    const hours = { open: '14:00', close: '00:00', breaks: [] };
    expect(toBlocks(1, hours)).toEqual([block('14:00', '24:00')]);
    expect(toDayHours([block('14:00:00', '24:00:00')], 1)).toEqual(hours);
  });

  it('cambia solo los días escogidos', () => {
    const week = [block('08:00:00', '12:00:00', 1), block('08:00:00', '12:00:00', 2)];
    expect(replaceDays(week, [2, 3], { open: '09:00', close: '18:00', breaks: [] })).toEqual([
      week[0],
      block('09:00', '18:00', 2),
      block('09:00', '18:00', 3),
    ]);
    expect(replaceDays(week, [2], null)).toEqual([week[0]]);
  });
});

describe('validar', () => {
  const withBreaks = (...breaks: DayHours['breaks']) => ({ ...LUNCH_DAY, breaks });

  it.each([
    LUNCH_DAY,
    withBreaks(),
    { open: '00:00', close: '00:00', breaks: [] },
    { ...LUNCH_DAY, close: '00:00' },
  ])('acepta un horario válido', (hours) => {
    expect(validateDayHours(hours)).toBeNull();
  });

  it.each([
    ['falta abrir', { open: '' }, { open: 'Escribe la hora' }],
    ['falta cerrar', { close: '' }, { close: 'Escribe la hora' }],
    ['abre a las 10:03', { open: '10:03' }, { open: 'Escribe la hora de 5 en 5 minutos' }],
    ['cierra a las 19:03', { close: '19:03' }, { close: 'Escribe la hora de 5 en 5 minutos' }],
    ['cierra al abrir', { close: '10:00' }, { close: expect.stringContaining('después') }],
    ['cierra de madrugada', { close: '02:00' }, { close: expect.stringContaining('después') }],
  ])('%s', (_case, changes, errors) => {
    expect(validateDayHours({ ...LUNCH_DAY, ...changes })).toEqual(errors);
  });

  it.each([
    ['sin una hora', '12:00', '', 'Escribe las dos horas'],
    ['a las 12:03', '12:03', '13:00', 'Escribe la hora de 5 en 5 minutos'],
    ['al revés', '13:00', '12:00', 'Debe terminar después de empezar'],
    ['al abrir', '10:00', '11:00', 'Debe quedar entre la hora de abrir y la de cerrar'],
    ['hasta cerrar', '18:00', '19:00', 'Debe quedar entre la hora de abrir y la de cerrar'],
    ['después de cerrar', '20:00', '21:00', 'Debe quedar entre la hora de abrir y la de cerrar'],
  ])('almuerzo %s', (_case, start, end, message) => {
    expect(validateDayHours(withBreaks({ start, end }))).toEqual({ breaks: [message] });
  });

  it('dos descansos que se cruzan o se tocan', () => {
    const message = 'Se cruza con otro descanso';
    expect(
      validateDayHours(
        withBreaks({ start: '12:00', end: '13:00' }, { start: '13:00', end: '14:00' }),
      ),
    ).toEqual({ breaks: [message, message] });
  });
});

it('muestra las horas en formato de 12 horas', () => {
  expect(formatSpan({ start: '10:00', end: '19:00' })).toBe('10:00 a. m. – 7:00 p. m.');
  expect(formatSpan({ start: '12:30', end: '13:30' })).toBe('12:30 – 1:30 p. m.');
  expect(formatSpan({ start: '14:00', end: '00:00' })).toBe('2:00 p. m. – 12:00 a. m.');
});
