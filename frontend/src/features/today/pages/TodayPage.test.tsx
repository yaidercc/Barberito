import { act, fireEvent, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAgenda } from '@/features/agenda/api/agenda.api';
import { fetchSlots, setAppointmentStatus } from '@/features/agenda/api/appointments.api';
import type { AgendaData } from '@/features/agenda/lib/build-agenda';
import { fetchBarber } from '@/features/barber/api/barber.api';
import { searchClients } from '@/features/clients/api/clients.api';
import { fetchActiveServices } from '@/features/services/api/services.api';
import { AppError } from '@/shared/lib/errors';
import { at, barber, makeAppointment, makeTimeOff, workingHours } from '@/test/agenda';
import { renderWithProviders } from '@/test/render';
import { TodayPage } from './TodayPage';

vi.mock('@/features/agenda/api/agenda.api');
vi.mock('@/features/agenda/api/appointments.api');
vi.mock('@/features/barber/api/barber.api');
vi.mock('@/features/clients/api/clients.api');
vi.mock('@/features/services/api/services.api');

const juan = makeAppointment('16:00', '16:45', {
  price: 35000,
  service: { id: 'service-2', name: 'Corte + barba', color: 'gold' },
});
const carlos = makeAppointment('14:00', '14:30', {
  status: 'DONE',
  client: { id: 'client-2', name: 'Carlos Gómez', phone: null },
});

function mockAgenda(data: Partial<AgendaData> = {}) {
  vi.mocked(fetchAgenda).mockResolvedValue({
    workingHours,
    appointments: [carlos, juan],
    timeOff: [],
    ...data,
  });
}

function open(now = at('15:48')) {
  vi.setSystemTime(now);
  renderWithProviders(
    <MemoryRouter>
      <TodayPage />
    </MemoryRouter>,
  );
}

const rows = async () =>
  within(await screen.findByRole('list', { name: 'Agenda del día' }))
    .getAllByRole('listitem')
    .map((row) => row.textContent);

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.mocked(fetchBarber).mockResolvedValue(barber);
  vi.mocked(fetchActiveServices).mockResolvedValue([]);
  vi.mocked(searchClients).mockResolvedValue([]);
  mockAgenda();
});
afterEach(() => vi.useRealTimers());

describe('TodayPage', () => {
  it('muestra la fecha, lo ganado y el siguiente cliente', async () => {
    open();
    expect(await screen.findByText('Lunes, 16 de noviembre')).toBeInTheDocument();
    const card = await screen.findByRole('button', { name: /Siguiente cliente/i });
    expect(card).toHaveTextContent(/en 12 min.*Juan Pérez.*Corte \+ barba · 45 min.*4:00 p\. m\./);
    expect(screen.getByText('Ganado hoy')).toHaveTextContent('$25.000');
    expect(fetchAgenda).toHaveBeenCalledWith({ start: at('00:00'), end: at('24:00') });
  });

  it('muestra en orden citas, bloqueos y solo los huecos que quedan', async () => {
    mockAgenda({ timeOff: [makeTimeOff('18:00', '19:00')] });
    open();
    const texts = await rows();
    expect(texts).toEqual([
      expect.stringMatching(/Carlos Gómez.*Corte · \$25\.000.*Hecho/),
      expect.stringMatching(/^Libre · 3:48 – 4:00 p\. m\. · 12 min\+ Agendar$/),
      expect.stringMatching(/Juan Pérez.*Corte \+ barba · \$35\.000/),
      expect.stringMatching(/^Libre · 4:45 – 6:00 p\. m\. · 1 h 15 min\+ Agendar$/),
      expect.stringMatching(/^Bloqueado · 6:00 – 7:00 p\. m\.Cita médica$/),
    ]);
  });

  it('no cuenta los segundos: la duración cuadra con las horas que se ven', async () => {
    open(new Date(at('15:48').getTime() + 36_000));
    expect(await rows()).toContain('Libre · 3:48 – 4:00 p. m. · 12 min+ Agendar');
    expect(screen.getByText('en 12 min')).toBeInTheDocument();
  });

  it('resalta la cita que sigue', async () => {
    open();
    expect(await screen.findByRole('button', { current: true })).toHaveTextContent('Juan Pérez');
  });

  it('agendar en un hueco abre el formulario con la primera hora libre', async () => {
    vi.mocked(fetchActiveServices).mockResolvedValue([
      { id: 's', name: 'Corte', duration_min: 30, price: 25000, color: 'red' },
    ]);
    vi.mocked(fetchSlots).mockResolvedValue([at('15:00'), at('16:45'), at('17:00')]);
    open();
    fireEvent.click(
      await screen.findByRole('button', { name: 'Agendar en el hueco de 4:45 – 7:00 p. m.' }),
    );
    fireEvent.click(await screen.findByRole('button', { name: /^Corte30/ }));
    expect(await screen.findByRole('button', { name: '4:45 p. m.', pressed: true })).toBeVisible();
    expect(screen.getByLabelText('Fecha')).toHaveValue('2026-11-16');
  });

  it('marcar como hecha desde la lista sube lo ganado', async () => {
    vi.mocked(setAppointmentStatus).mockImplementation(async () =>
      mockAgenda({ appointments: [carlos, { ...juan, status: 'DONE' }] }),
    );
    open();
    const done = await screen.findByRole('button', {
      name: 'Marcar como hecha la cita de Juan Pérez',
    });
    fireEvent.click(done);
    fireEvent.click(done);
    await vi.waitFor(() => expect(screen.getByText('Ganado hoy')).toHaveTextContent('$60.000'));
    expect(setAppointmentStatus).toHaveBeenCalledExactlyOnceWith(juan.id, 'DONE');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeInTheDocument();
  });

  it('avanza con el reloj', async () => {
    open();
    await screen.findByText('en 12 min');
    act(() => vi.advanceTimersByTime(60_000));
    expect(screen.getByText('en 11 min')).toBeInTheDocument();
    expect(fetchAgenda).toHaveBeenCalledOnce();
  });

  it('al pasar la medianoche muestra el nuevo día', async () => {
    open(at('23:59'));
    await screen.findByText('Lunes, 16 de noviembre');
    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(screen.getByText('Martes, 17 de noviembre')).toBeInTheDocument();
  });

  it('al volver a la app pide los datos de nuevo', async () => {
    open();
    await screen.findByText('en 12 min');
    mockAgenda({ appointments: [] });
    act(() => void window.dispatchEvent(new Event('visibilitychange')));
    expect(await screen.findByText('No tienes más citas hoy')).toBeInTheDocument();
  });

  it('un bloqueo que ya pasó se sigue viendo', async () => {
    mockAgenda({ appointments: [], timeOff: [makeTimeOff('10:00', '11:00')] });
    open();
    expect(await rows()).toEqual([
      expect.stringMatching(/^Bloqueado · 10:00 – 11:00 a\. m\./),
      expect.stringMatching(/^Libre · 3:48 – 7:00 p\. m\. · 3 h 12 min/),
    ]);
  });

  it('después de cerrar, un día sin citas no dice que no trabaja', async () => {
    mockAgenda({ appointments: [] });
    open(at('19:30'));
    expect(await screen.findByText('No hay citas ni horas libres')).toBeInTheDocument();
    expect(screen.queryByText('Hoy no trabajas')).not.toBeInTheDocument();
    expect(screen.queryByText(/^Libre/)).not.toBeInTheDocument();
  });

  it('un día cerrado lo dice y lleva al calendario', async () => {
    mockAgenda({ appointments: [] });
    open(at('10:00', '2026-11-22'));
    expect(await screen.findByText('Hoy no trabajas')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver el calendario' })).toHaveAttribute(
      'href',
      '/app/calendario',
    );
  });

  it('sin ningún horario dice que falta y lleva a Ajustes', async () => {
    mockAgenda({ appointments: [], workingHours: [] });
    open();
    expect(await screen.findByText(/^Todavía no tienes horario/)).toBeInTheDocument();
    expect(screen.queryByText('Hoy no trabajas')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a Ajustes' })).toHaveAttribute(
      'href',
      '/app/ajustes',
    );
  });

  it('si no carga la agenda dice por qué y deja reintentar', async () => {
    vi.mocked(fetchAgenda).mockRejectedValueOnce(new AppError('NETWORK', 'Sin conexión'));
    open();
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('en 12 min')).toBeInTheDocument();
  });
});
