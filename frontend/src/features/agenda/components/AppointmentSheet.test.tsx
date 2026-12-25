import { fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@/shared/lib/errors';
import { barber, makeAppointment } from '@/test/agenda';
import { installClipboard } from '@/test/clipboard';
import { renderWithProviders } from '@/test/render';
import { setAppointmentStatus } from '../api/appointments.api';
import type { Appointment } from '../lib/agenda-types';
import { AppointmentSheet } from './AppointmentSheet';

vi.mock('../api/appointments.api');

const onMove = vi.fn();

/** Como en la app: el panel se quita al cerrarse. */
function Host({ appointment }: { appointment: Appointment }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <AppointmentSheet
      barber={barber}
      appointment={appointment}
      onMove={onMove}
      onClose={() => setOpen(false)}
    />
  );
}

const open = (overrides: Partial<Appointment> = {}) =>
  renderWithProviders(<Host appointment={makeAppointment('16:00', '16:30', overrides)} />);
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  onMove.mockReset();
  vi.mocked(setAppointmentStatus).mockReset().mockResolvedValue();
});

afterEach(() => vi.unstubAllGlobals());

describe('AppointmentSheet', () => {
  it('muestra los datos de la cita', () => {
    open({ notes: 'Degradado bajo' });
    const dialog = screen.getByRole('dialog', { name: 'Juan Pérez' });
    for (const text of [
      'Corte',
      'Lunes, 16 de noviembre',
      '4:00 – 4:30 p. m.',
      '$25.000',
      '+573001234567',
      'Degradado bajo',
    ]) {
      expect(dialog).toHaveTextContent(text);
    }
  });

  it.each([
    ['Hecho', 'DONE', 'Cita marcada como hecha'],
    ['No asistió', 'NO_SHOW', 'Cita marcada como no asistió'],
    ['Cancelar cita', 'CANCELLED', 'Cita cancelada'],
  ])('%s: cambia el estado, lo avisa y se puede deshacer', async (button, status, message) => {
    open();
    click(button);
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(setAppointmentStatus).toHaveBeenLastCalledWith(expect.any(String), status);

    click('Deshacer');
    expect(await screen.findByText('La cita volvió a la agenda')).toBeInTheDocument();
    expect(setAppointmentStatus).toHaveBeenLastCalledWith(expect.any(String), 'BOOKED');
  });

  it('si al deshacer el hueco ya se ocupó, lo dice', async () => {
    open();
    click('Cancelar cita');
    await screen.findByText('Cita cancelada');
    vi.mocked(setAppointmentStatus).mockRejectedValue(
      new AppError('SLOT_TAKEN', 'Ese horario ya no está disponible'),
    );
    click('Deshacer');
    expect(await screen.findByText('Ese horario ya no está disponible')).toBeInTheDocument();
  });

  it('una cita hecha solo puede volver a agendada', async () => {
    open({ status: 'DONE' });
    expect(screen.queryByRole('button', { name: 'Mover' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copiar confirmación' })).not.toBeInTheDocument();
    click('Volver a agendada');
    expect(await screen.findByText('La cita volvió a la agenda')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Deshacer' })).not.toBeInTheDocument();
  });

  it('copia la confirmación con el precio de la cita, sin teléfono ni notas', async () => {
    const writeText = installClipboard();
    open({ price: 20000, notes: 'Degradado bajo' });
    click('Copiar confirmación');
    expect(await screen.findByText('Copiado')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledExactlyOnceWith(`¡Hola Juan! 💈
Tu cita en *Barbería Cabrera* quedó agendada:

📅 *Lunes 16 de noviembre*
🕓 *4:00 p. m.*
✂️ Corte · $20.000

Llega 5 minutos antes.`);
  });

  it('abre el formulario para mover', () => {
    open();
    click('Mover');
    expect(onMove).toHaveBeenCalledOnce();
  });
});
