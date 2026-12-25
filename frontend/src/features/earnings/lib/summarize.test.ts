import { describe, expect, it } from 'vitest';
import { getPeriod } from '@/shared/lib/period';
import { at, MONDAY, TIMEZONE } from '@/test/agenda';
import { groupByWeek, summarize, totalBefore, type EarningsRow } from './summarize';

const row = (
  day: string,
  price: number,
  { time = '10:00', status = 'DONE' as EarningsRow['status'] } = {},
): EarningsRow => ({ starts_at: at(time, day).toISOString(), price, status });

const week = (rows: EarningsRow[]) =>
  summarize(rows, { from: MONDAY, to: '2026-11-22', timezone: TIMEZONE });
const month = (date: string, rows: EarningsRow[] = []) => {
  const { from, to } = getPeriod('mes', date);
  return summarize(rows, { from, to, timezone: TIMEZONE });
};

describe('summarize', () => {
  it('solo suman las citas hechas', () => {
    const result = week([
      row(MONDAY, 25000),
      row(MONDAY, 35000, { status: 'BOOKED' }),
      row(MONDAY, 15000, { status: 'NO_SHOW' }),
      row(MONDAY, 15000, { status: 'CANCELLED' }),
    ]);
    expect(result).toMatchObject({ total: 25000, services: 1, noShows: 1 });
  });

  it('servicios, ticket promedio y día más fuerte', () => {
    expect(
      week([row(MONDAY, 25000), row('2026-11-18', 15000), row('2026-11-20', 35000)]),
    ).toMatchObject({
      total: 75000,
      services: 3,
      averageTicket: 25000,
      bestDay: { date: '2026-11-20', total: 35000 },
    });
  });

  it('el ticket promedio se redondea al peso', () => {
    expect(week([25000, 25000, 15000].map((price) => row(MONDAY, price))).averageTicket).toBe(
      21667,
    );
  });

  it('la semana incluye los días en 0', () => {
    const { days } = week([row(MONDAY, 25000), row(MONDAY, 15000), row('2026-11-18', 15000)]);
    expect(days.map((day) => day.total)).toEqual([40000, 0, 15000, 0, 0, 0, 0]);
  });

  it('una cita de las 8 p. m. suma en el día de Bogotá, no en el de UTC', () => {
    const late = row(MONDAY, 25000, { time: '20:00' });
    expect(late.starts_at).toBe('2026-11-17T01:00:00.000Z');
    expect(week([late]).days[0]).toEqual({ date: MONDAY, total: 25000 });
  });

  it('si dos días empatan, vale el primero', () => {
    expect(week([row('2026-11-19', 25000), row('2026-11-17', 25000)]).bestDay?.date).toBe(
      '2026-11-17',
    );
  });

  it('sin citas hechas no hay promedio ni mejor día', () => {
    expect(week([row(MONDAY, 25000, { status: 'NO_SHOW' })])).toMatchObject({
      total: 0,
      services: 0,
      averageTicket: null,
      noShows: 1,
      bestDay: null,
    });
  });

  it.each([
    ['2027-02-10', 28],
    ['2028-02-10', 29],
    ['2026-11-10', 30],
    ['2026-12-10', 31],
  ])('el mes de %s tiene %d días', (date, length) => {
    const last = `${date.slice(0, 8)}${length}`;
    const { days } = month(date, [row(last, 25000, { time: '23:00' })]);
    expect(days).toHaveLength(length);
    expect(days.at(-1)).toEqual({ date: last, total: 25000 });
  });
});

describe('totalBefore', () => {
  it('cuenta solo lo hecho antes de esa hora', () => {
    const rows = [
      row(MONDAY, 25000, { time: '14:30' }),
      row(MONDAY, 35000, { time: '15:00' }),
      row(MONDAY, 15000, { time: '11:00', status: 'NO_SHOW' }),
    ];
    expect(totalBefore(rows, at('15:00'))).toBe(25000);
  });
});

describe('groupByWeek', () => {
  it('corta las semanas en los bordes del mes y suman el total', () => {
    const { days, total } = month('2026-12-10', [
      row('2026-12-06', 10000),
      row('2026-12-07', 20000),
      row('2026-12-13', 30000),
      row('2026-12-31', 40000),
    ]);
    const weeks = groupByWeek(days);
    expect(weeks.map(({ from, to }) => `${from.slice(8)}-${to.slice(8)}`)).toEqual([
      '01-06',
      '07-13',
      '14-20',
      '21-27',
      '28-31',
    ]);
    expect(weeks.map((item) => item.total)).toEqual([10000, 50000, 0, 0, 40000]);
    expect(weeks.reduce((sum, item) => sum + item.total, 0)).toBe(total);
  });

  it('un mes puede tener 6 semanas', () => {
    // Agosto de 2026 empieza un sábado y termina un lunes.
    const weeks = groupByWeek(month('2026-08-10').days);
    expect(weeks).toHaveLength(6);
    expect(weeks.at(-1)).toMatchObject({ from: '2026-08-31', to: '2026-08-31' });
  });
});
