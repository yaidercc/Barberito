import { describe, expect, it } from 'vitest';
import { clip, mergeTouching, minutesBetween, overlaps, subtract, type Range } from './intervals';

/** r('10:00', '11:30') en un día cualquiera. */
const r = (start: string, end: string): Range => ({
  start: new Date(`2026-11-16T${start}:00Z`),
  end: new Date(`2026-11-16T${end}:00Z`),
});

describe('intervals', () => {
  it('tocar el borde no es cruzarse', () => {
    expect(overlaps(r('10:00', '11:00'), r('11:00', '12:00'))).toBe(false);
    expect(overlaps(r('10:00', '11:00'), r('10:59', '12:00'))).toBe(true);
  });

  it('mide los minutos', () => {
    expect(minutesBetween(r('10:00', '12:30'))).toBe(150);
  });

  it('recorta a los límites', () => {
    expect(clip(r('18:00', '21:00'), r('13:30', '19:00'))).toEqual(r('18:00', '19:00'));
    expect(clip(r('19:00', '21:00'), r('13:30', '19:00'))).toBeNull();
  });

  it.each([
    ['en la mitad', [r('11:00', '11:30')], [r('10:00', '11:00'), r('11:30', '12:30')]],
    ['al inicio', [r('09:00', '10:30')], [r('10:30', '12:30')]],
    ['todo', [r('09:00', '13:00')], []],
    ['sin cruce', [r('13:00', '14:00')], [r('10:00', '12:30')]],
    ['varios', [r('12:00', '12:30'), r('10:00', '10:30')], [r('10:30', '12:00')]],
  ])('resta cortes: %s', (_case, cuts, expected) => {
    expect(subtract(r('10:00', '12:30'), cuts)).toEqual(expected);
  });

  it('une los que se tocan sin cambiar los originales', () => {
    const input = [r('12:00', '14:00'), r('10:00', '12:00'), r('15:00', '16:00')];
    expect(mergeTouching(input)).toEqual([r('10:00', '14:00'), r('15:00', '16:00')]);
    expect(input[1]).toEqual(r('10:00', '12:00'));
  });
});
