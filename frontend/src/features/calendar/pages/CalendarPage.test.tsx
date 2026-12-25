import { act, fireEvent, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAgenda } from '@/features/agenda/api/agenda.api';
import { fetchSlots } from '@/features/agenda/api/appointments.api';
import { fetchBarber } from '@/features/barber/api/barber.api';
import { searchClients } from '@/features/clients/api/clients.api';
import { fetchActiveServices } from '@/features/services/api/services.api';
import { at, barber, makeAppointment, makeTimeOff, workingHours } from '@/test/agenda';
import { renderWithProviders } from '@/test/render';
import { HOUR_HEIGHT } from '../lib/week-layout';
import { CalendarPage } from './CalendarPage';

vi.mock('@/features/agenda/api/agenda.api');
vi.mock('@/features/agenda/api/appointments.api');
vi.mock('@/features/barber/api/barber.api');
vi.mock('@/features/clients/api/clients.api');
vi.mock('@/features/services/api/services.api');

function open(search = '') {
  const router = createMemoryRouter(
    [
      { path: '/app/hoy', element: <p>Pantalla Hoy</p> },
      { path: '/app/calendario', element: <CalendarPage /> },
    ],
    { initialEntries: ['/app/hoy', `/app/calendario${search}`], initialIndex: 1 },
  );
  renderWithProviders(<RouterProvider router={router} />);
  return router;
}

const click = async (name: string | RegExp) =>
  fireEvent.click(await screen.findByRole('button', { name }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(at('15:20')); // lunes 16 de noviembre
  vi.mocked(fetchBarber).mockResolvedValue(barber);
  vi.mocked(searchClients).mockResolvedValue([]);
  vi.mocked(fetchActiveServices).mockResolvedValue([
    { id: 's', name: 'Corte', duration_min: 30, price: 25000, color: 'red' },
  ]);
  vi.mocked(fetchSlots).mockImplementation(async ({ date }) =>
    ['15:00', '15:15', '15:30'].map((time) => at(time, date)),
  );
  vi.mocked(fetchAgenda).mockResolvedValue({
    workingHours,
    appointments: [
      makeAppointment('16:00', '16:30'),
      makeAppointment('10:00', '14:00', {
        day: '2026-11-18',
        service: { id: 'service-2', name: 'Barba', color: 'blue' },
      }),
    ],
    timeOff: [makeTimeOff('16:00', '19:00', '2026-11-19')],
  });
});
afterEach(() => vi.useRealTimers());

describe('navegar', () => {
  it('abre en la semana actual', async () => {
    open();
    expect(await screen.findByText('16 – 22 nov')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Semana' })).toHaveAttribute('aria-pressed', 'true');
    expect(fetchAgenda).toHaveBeenCalledWith({
      start: at('00:00'),
      end: at('24:00', '2026-11-22'),
    });
  });

  it.each([
    ['?vista=dia&fecha=2027-01-07', 'Jueves, 7 de enero'],
    ['?vista=mes&fecha=2027-01-07', 'Enero 2027'],
    ['?vista=semana', '16 – 22 nov'],
    ['?vista=año&fecha=2027-01-07', '16 – 22 nov'],
    ['?vista=dia&fecha=2027-02-30', '16 – 22 nov'],
  ])('%s muestra "%s"', async (search, title) => {
    open(search);
    expect(await screen.findByText(title)).toBeInTheDocument();
  });

  it.each([
    ['dia', 'Martes, 17 de noviembre', 'Domingo, 15 de noviembre', 'Lunes, 16 de noviembre'],
    ['semana', '23 – 29 nov', '9 – 15 nov', '16 – 22 nov'],
    ['mes', 'Diciembre 2026', 'Octubre 2026', 'Noviembre 2026'],
  ])('flechas y "Hoy" en la vista %s', async (view, next, previous, current) => {
    open(`?vista=${view}`);
    await click('Siguiente');
    expect(screen.getByText(next)).toBeInTheDocument();
    await click('Anterior');
    await click('Anterior');
    expect(screen.getByText(previous)).toBeInTheDocument();
    await click('Hoy');
    expect(screen.getByText(current)).toBeInTheDocument();
  });

  it('"atrás" sale del calendario aunque se haya cambiado de semana', async () => {
    const router = open();
    await click('Siguiente');
    await click('Siguiente');
    await click('Mes');
    expect(router.state.location.search).toBe('?vista=mes&fecha=2026-11-30');
    await act(() => router.navigate(-1));
    expect(screen.getByText('Pantalla Hoy')).toBeInTheDocument();
  });
});

describe('semana', () => {
  it('muestra citas, huecos y bloqueos, y no ofrece lo que ya pasó', async () => {
    open();
    const monday = within(await screen.findByRole('group', { name: 'Lunes, 16 de noviembre' }));
    expect(monday.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      'Agendar en el hueco libre, lun 16 nov, 3:20 – 4:00 p. m.',
      'Juan Pérez, Corte, lun 16 nov, 4:00 – 4:30 p. m.',
      'Agendar en el hueco libre, lun 16 nov, 4:30 – 7:00 p. m.',
    ]);
    expect(monday.getByTestId('now-line')).toBeInTheDocument();
    expect(screen.getAllByTestId('now-line')).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: 'Bloqueado, jue 19 nov, 4:00 – 7:00 p. m.' }),
    ).toBeInTheDocument();
  });

  it('tocar un hueco sugiere la hora de ese punto', async () => {
    open();
    const free = await screen.findByRole('button', {
      name: 'Agendar en el hueco libre, mar 17 nov, 1:30 – 7:00 p. m.',
    });
    // Un toque a la altura de las 3:20 p. m.
    fireEvent.click(free, { detail: 1, clientY: ((60 + 50) / 60) * HOUR_HEIGHT });
    fireEvent.click(await screen.findByRole('button', { name: /^Corte30/ }));
    expect(
      await screen.findByRole('button', { name: '3:15 p. m.', pressed: true }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Fecha')).toHaveValue('2026-11-17');
  });

  it('tocar una cita abre su detalle', async () => {
    open();
    await click(/^Juan Pérez, Corte, lun/);
    expect(screen.getByRole('dialog', { name: 'Juan Pérez' })).toBeInTheDocument();
  });

  it('la leyenda dice qué servicio es cada color', async () => {
    open();
    const legend = await screen.findByRole('list', { name: 'Colores de los servicios' });
    expect(
      within(legend)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Corte', 'Barba']);
  });

  it('tocar el encabezado abre el día, y "atrás" vuelve a la semana', async () => {
    const router = open();
    await click('Ver Miércoles, 18 de noviembre');
    expect(screen.getByText('Miércoles, 18 de noviembre')).toBeInTheDocument();
    expect(await screen.findByRole('list', { name: 'Agenda del día' })).toBeInTheDocument();
    await act(() => router.navigate(-1));
    expect(screen.getByText('16 – 22 nov')).toBeInTheDocument();
  });
});

describe('mes', () => {
  it('muestra cuántas citas hay y qué tan ocupado está cada día', async () => {
    open('?vista=mes');
    // El 18 tiene una cita de 4 h, con 1 h de almuerzo adentro, y 5 h libres.
    expect(
      await screen.findByRole('button', {
        name: 'Miércoles, 18 de noviembre: 1 cita, 44 % ocupado',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Martes, 17 de noviembre: 0 citas, 0 % ocupado' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Domingo, 22 de noviembre: cerrado' }),
    ).toBeInTheDocument();
  });

  it.each([
    ['2027-02-10', 28, '1'], // empieza en lunes
    ['2026-11-10', 30, '7'], // empieza en domingo
    ['2028-02-10', 29, '2'],
  ])('%s: %d días y el primero en la columna %s', async (date, count, column) => {
    open(`?vista=mes&fecha=${date}`);
    const days = await screen.findAllByRole('listitem');
    expect(days).toHaveLength(count);
    expect(days[0]!.style.gridColumnStart).toBe(column);
  });

  it('tocar un día lo abre, y "atrás" vuelve al mes', async () => {
    const router = open('?vista=mes');
    await click(/^Jueves, 19 de noviembre/);
    expect(await screen.findByText('Jueves, 19 de noviembre')).toBeInTheDocument();
    await act(() => router.navigate(-1));
    expect(screen.getByText('Noviembre 2026')).toBeInTheDocument();
  });
});

describe('día', () => {
  it('un día cerrado lo dice, y se puede agendar igual', async () => {
    open('?vista=dia&fecha=2026-11-22');
    expect(await screen.findByText('Este día no trabajas')).toBeInTheDocument();
    await click('Agendar');
    expect(screen.getByLabelText('Fecha')).toHaveValue('2026-11-22');
  });

  it('sin ningún horario dice que falta configurarlo', async () => {
    vi.mocked(fetchAgenda).mockResolvedValue({ workingHours: [], appointments: [], timeOff: [] });
    open('?vista=dia');
    expect(await screen.findByText(/^Todavía no tienes horario/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a Ajustes' })).toBeInTheDocument();
  });

  it('bloquear tiempo abre el formulario con el día que se ve', async () => {
    open('?vista=dia&fecha=2026-11-20');
    await click('Bloquear tiempo');
    expect(screen.getByLabelText('Desde')).toHaveValue('2026-11-20');
  });
});
