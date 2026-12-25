import { describe, expect, it } from 'vitest';
import { zonedToDate } from '@/shared/lib/dates';
import { buildConfirmationText, type ConfirmationData } from './confirmation-text';

const BOGOTA = 'America/Bogota';
const DATA: ConfirmationData = {
  shopName: 'Barbería Cabrera',
  note: 'Llega 5 minutos antes. Si no puedes venir, avísame con tiempo.',
  clientName: 'Carlos Gómez',
  serviceName: 'Corte + barba',
  price: 35000,
  startsAt: zonedToDate('2026-12-26', '16:00', BOGOTA),
  timezone: BOGOTA,
};
const build = (changes: Partial<ConfirmationData> = {}) =>
  buildConfirmationText({ ...DATA, ...changes });

describe('buildConfirmationText', () => {
  it('con los datos completos', () => {
    expect(build()).toBe(`¡Hola Carlos! 💈
Tu cita en *Barbería Cabrera* quedó agendada:

📅 *Sábado 26 de diciembre*
🕓 *4:00 p. m.*
✂️ Corte + barba · $35.000

Llega 5 minutos antes. Si no puedes venir, avísame con tiempo.`);
  });

  it.each(['', '  \n'])('sin nota termina en el servicio', (note) => {
    expect(build({ note })).toMatch(/· \$35\.000$/);
  });

  it('una cita de noche conserva el día de Bogotá, aunque en UTC ya sea otro', () => {
    const text = build({ startsAt: new Date('2026-12-27T00:30:00Z') });
    expect(text).toContain('📅 *Sábado 26 de diciembre*');
    expect(text).toContain('🕓 *7:30 p. m.*');
  });

  it.each(['carlos andrés gómez', '  Carlos  Gómez', 'Carlos'])(
    'saluda a "%s" por su primer nombre',
    (clientName) => {
      expect(build({ clientName })).toMatch(/^¡Hola Carlos! 💈\n/);
    },
  );

  it('pone en mayúscula una letra con tilde', () => {
    expect(build({ clientName: 'álvaro' })).toMatch(/^¡Hola Álvaro!/);
  });
});
