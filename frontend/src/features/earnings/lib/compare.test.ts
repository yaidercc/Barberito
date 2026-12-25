import { describe, expect, it } from 'vitest';
import { getPeriod, type PeriodView } from '@/shared/lib/period';
import { at, TIMEZONE } from '@/test/agenda';
import { changePercent, comparableEnd } from './compare';

const end = (view: PeriodView, date: string, now: Date) =>
  comparableEnd(view, getPeriod(view, date), now, TIMEZONE);

describe('comparableEnd', () => {
  it.each<[string, PeriodView, string, Date, Date]>([
    ['el día', 'dia', '2026-11-17', at('15:00', '2026-11-17'), at('15:00', '2026-11-16')],
    ['la semana', 'semana', '2026-11-17', at('15:00', '2026-11-17'), at('15:00', '2026-11-10')],
    ['el mes', 'mes', '2026-11-17', at('15:00', '2026-11-17'), at('15:00', '2026-10-17')],
    ['enero', 'mes', '2027-01-05', at('15:00', '2027-01-05'), at('15:00', '2026-12-05')],
  ])('%s en curso se compara hasta la misma altura', (_name, view, date, now, expected) => {
    expect(end(view, date, now)).toEqual(expected);
  });

  it('de noche sigue siendo el día del barbero, aunque en UTC ya sea otro', () => {
    const now = at('20:00', '2026-11-17');
    expect(end('semana', '2026-11-17', now)).toEqual(at('20:00', '2026-11-10'));
  });

  it.each<[PeriodView, string, Date]>([
    ['dia', '2026-11-10', at('24:00', '2026-11-09')],
    ['semana', '2026-11-10', at('24:00', '2026-11-08')],
    ['mes', '2026-10-10', at('24:00', '2026-09-30')],
  ])('%s terminado se compara con el anterior completo', (view, date, expected) => {
    expect(end(view, date, at('15:00', '2026-11-17'))).toEqual(expected);
  });

  it('si el mes pasado no tuvo ese día, cuenta completo', () => {
    expect(end('mes', '2027-03-31', at('15:00', '2027-03-31'))).toEqual(at('24:00', '2027-02-28'));
  });
});

describe('changePercent', () => {
  it.each([
    [560000, 500000, 12],
    [100000, 80000, 25],
    [92000, 100000, -8],
    [0, 80000, -100],
    [80000, 80000, 0],
    [80000, 0, null],
    [0, 0, null],
  ])('de %d frente a %d: %s', (current, previous, expected) => {
    expect(changePercent(current, previous)).toBe(expected);
  });
});
