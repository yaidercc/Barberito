import { describe, expect, it } from 'vitest';
import { formatLongDate } from './dates';

describe('formatLongDate', () => {
  it('escribe la fecha en español con mayúscula inicial', () => {
    expect(formatLongDate(new Date('2026-12-22T15:00:00Z'), 'America/Bogota')).toBe(
      'Martes, 22 de diciembre',
    );
  });

  it('usa el día del barbero y no el del celular', () => {
    // 8:00 p. m. del 24 en Bogotá: en Madrid ya es 25.
    const date = new Date('2026-12-25T01:00:00Z');
    expect(formatLongDate(date, 'America/Bogota')).toBe('Jueves, 24 de diciembre');
    expect(formatLongDate(date, 'Europe/Madrid')).toBe('Viernes, 25 de diciembre');
  });
});
