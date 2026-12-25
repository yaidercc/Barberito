import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  daysToRange,
  eachDay,
  endOfMonth,
  formatDayRange,
  formatDuration,
  formatFullDate,
  formatLongDate,
  formatMonth,
  formatShortDate,
  formatTime,
  formatTimeRange,
  isDateKey,
  isoWeekday,
  startOfWeek,
  toDateKey,
  toTimeInput,
  zonedToDate,
} from './dates';

const BOGOTA = 'America/Bogota';

describe('zona horaria', () => {
  it('usa el día del barbero y no el del celular', () => {
    // 8:00 p. m. del 24 en Bogotá: en Madrid ya es 25.
    const date = new Date('2026-12-25T01:00:00Z');
    expect(toDateKey(date, BOGOTA)).toBe('2026-12-24');
    expect(toDateKey(date, 'Europe/Madrid')).toBe('2026-12-25');
    expect(toTimeInput(date, BOGOTA)).toBe('20:00');
  });

  it('convierte una hora del barbero en un momento exacto', () => {
    expect(zonedToDate('2026-11-16', '10:00', BOGOTA)).toEqual(new Date('2026-11-16T15:00:00Z'));
    expect(zonedToDate('2026-11-16', '10:00:00', BOGOTA)).toEqual(new Date('2026-11-16T15:00:00Z'));
    expect(zonedToDate('2026-11-16', '24:00:00', BOGOTA)).toEqual(new Date('2026-11-17T05:00:00Z'));
  });

  it('el rango incluye el último día completo', () => {
    expect(daysToRange('2026-11-16', '2026-11-22', BOGOTA)).toEqual({
      start: new Date('2026-11-16T05:00:00Z'),
      end: new Date('2026-11-23T05:00:00Z'),
    });
  });
});

describe('cuentas con días', () => {
  it('reconoce fechas reales', () => {
    expect(isDateKey('2028-02-29')).toBe(true);
    for (const value of ['2026-02-30', '2026-13-01', '2026-1-1', 'hoy', '']) {
      expect(isDateKey(value)).toBe(false);
    }
  });

  it('suma días y meses cruzando el año', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addMonths('2026-12-31', 1)).toBe('2027-01-01');
    expect(addMonths('2026-01-31', -1)).toBe('2025-12-01');
    expect(endOfMonth('2028-02-10')).toBe('2028-02-29');
  });

  it('la semana va de lunes a domingo', () => {
    expect(isoWeekday('2026-11-16')).toBe(1);
    expect(isoWeekday('2026-11-22')).toBe(7);
    expect(startOfWeek('2026-11-22')).toBe('2026-11-16');
    expect(startOfWeek('2026-11-16')).toBe('2026-11-16');
    expect(eachDay('2026-11-30', '2026-12-02')).toEqual(['2026-11-30', '2026-12-01', '2026-12-02']);
  });
});

describe('textos', () => {
  const at = (time: string) => zonedToDate('2026-11-16', time, BOGOTA);

  it('escribe las fechas en español', () => {
    expect(formatLongDate('2026-12-22')).toBe('Martes, 22 de diciembre');
    expect(formatFullDate('2026-12-26')).toBe('Sábado 26 de diciembre');
    expect(formatShortDate('2026-11-18')).toBe('mié 18 nov');
    expect(formatMonth('2026-11-18')).toBe('Noviembre 2026');
    expect(formatDayRange('2026-11-16', '2026-11-22')).toBe('16 – 22 nov');
    expect(formatDayRange('2026-11-30', '2026-12-06')).toBe('30 nov – 6 dic');
  });

  it.each([
    ['16:00', '4:00 p. m.'],
    ['00:05', '12:05 a. m.'],
    ['12:00', '12:00 p. m.'],
  ])('hora %s', (time, text) => {
    expect(formatTime(at(time), BOGOTA)).toBe(text);
  });

  it('escribe rangos sin repetir a. m. o p. m.', () => {
    expect(formatTimeRange({ start: at('15:30'), end: at('17:00') }, BOGOTA)).toBe(
      '3:30 – 5:00 p. m.',
    );
    expect(formatTimeRange({ start: at('11:30'), end: at('13:00') }, BOGOTA)).toBe(
      '11:30 a. m. – 1:00 p. m.',
    );
  });

  it.each([
    [90, '1 h 30 min'],
    [60, '1 h'],
    [45, '45 min'],
    [0, '0 min'],
  ])('duración de %d minutos', (minutes, text) => {
    expect(formatDuration(minutes)).toBe(text);
  });
});
