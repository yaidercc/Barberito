import { fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@/shared/lib/errors';
import { at, barber, makeAppointment, makeTimeOff, MONDAY } from '@/test/agenda';
import { renderWithProviders } from '@/test/render';
import { fetchBookedWithin } from '../api/appointments.api';
import { createTimeOff, deleteTimeOff } from '../api/time-off.api';
import { TimeOffFormSheet } from './TimeOffFormSheet';
import { TimeOffSheet } from './TimeOffSheet';

vi.mock('../api/appointments.api');
vi.mock('../api/time-off.api');

const onClose = vi.fn();
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(fetchBookedWithin).mockResolvedValue([]);
  vi.mocked(createTimeOff).mockResolvedValue();
  vi.mocked(deleteTimeOff).mockResolvedValue();
});

describe('bloquear tiempo', () => {
  function openForm() {
    renderWithProviders(<TimeOffFormSheet barber={barber} date={MONDAY} onClose={onClose} />);
  }

  function fill() {
    type('Hora de inicio', '16:00');
    type('Hora de fin', '19:00');
  }

  it('guarda el rato con su motivo', async () => {
    openForm();
    fill();
    type('Motivo (opcional)', ' Cita médica ');
    click('Bloquear');
    await vi.waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(createTimeOff).toHaveBeenCalledWith({
      barberId: 'barber-1',
      start: at('16:00'),
      end: at('19:00'),
      reason: 'Cita médica',
    });
    expect(screen.getByText('Tiempo bloqueado')).toBeInTheDocument();
  });

  it('puede durar varios días, y el fin acompaña al inicio', async () => {
    openForm();
    type('Desde', '2026-11-18');
    expect(screen.getByLabelText('Hasta')).toHaveValue('2026-11-18');
    type('Hasta', '2026-11-20');
    fill();
    click('Bloquear');
    await vi.waitFor(() => expect(createTimeOff).toHaveBeenCalled());
    expect(createTimeOff).toHaveBeenCalledWith(
      expect.objectContaining({
        start: at('16:00', '2026-11-18'),
        end: at('19:00', '2026-11-20'),
        reason: null,
      }),
    );
  });

  it('muestra las citas que quedaron dentro', async () => {
    vi.mocked(fetchBookedWithin).mockResolvedValue([
      makeAppointment('16:00', '16:30'),
      makeAppointment('18:00', '18:30', {
        client: { id: 'client-2', name: 'Mateo López', phone: null },
      }),
    ]);
    openForm();
    fill();
    click('Bloquear');
    expect(await screen.findByText(/No se cancelaron/)).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Juan Pérezlun 16 nov, 4:00 – 4:30 p. m.',
      'Mateo Lópezlun 16 nov, 6:00 – 6:30 p. m.',
    ]);
    expect(onClose).not.toHaveBeenCalled();
  });

  it.each(['16:00', '15:00'])('no acepta un fin a las %s si empieza a las 16:00', (end) => {
    openForm();
    type('Hora de inicio', '16:00');
    type('Hora de fin', end);
    click('Bloquear');
    expect(screen.getByLabelText('Hora de fin')).toHaveAccessibleDescription(
      'Debe terminar después de empezar',
    );
    expect(createTimeOff).not.toHaveBeenCalled();
  });

  it('si se guardó pero no pudo buscar las citas, no lo muestra como un fallo', async () => {
    vi.mocked(fetchBookedWithin).mockRejectedValue(new AppError('NETWORK', 'Sin conexión'));
    openForm();
    fill();
    click('Bloquear');
    expect(await screen.findByText(/Revisa si tenías citas/)).toBeInTheDocument();
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe('quitar un bloqueo', () => {
  const timeOff = makeTimeOff('16:00', '19:00');

  function Host() {
    const [open, setOpen] = useState(true);
    return (
      open && <TimeOffSheet barber={barber} timeOff={timeOff} onClose={() => setOpen(false)} />
    );
  }

  it('lo quita y se puede deshacer', async () => {
    renderWithProviders(<Host />);
    expect(screen.getByRole('dialog')).toHaveTextContent('lun 16 nov, 4:00 – 7:00 p. m.');
    click('Quitar bloqueo');
    expect(await screen.findByText('Bloqueo quitado')).toBeInTheDocument();
    expect(deleteTimeOff).toHaveBeenCalledWith(timeOff.id);

    click('Deshacer');
    expect(await screen.findByText('El bloqueo volvió a la agenda')).toBeInTheDocument();
    expect(createTimeOff).toHaveBeenCalledWith({
      barberId: 'barber-1',
      start: at('16:00'),
      end: at('19:00'),
      reason: 'Cita médica',
    });
  });
});
