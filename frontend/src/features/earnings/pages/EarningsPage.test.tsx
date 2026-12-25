import { act, fireEvent, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAppointmentStatus } from '@/features/agenda/api/appointments.api';
import { useAppointmentStatus } from '@/features/agenda/hooks/useAppointmentStatus';
import { fetchBarber } from '@/features/barber/api/barber.api';
import { AppError } from '@/shared/lib/errors';
import type { Range } from '@/shared/lib/intervals';
import { at, barber, MONDAY } from '@/test/agenda';
import { renderWithProviders } from '@/test/render';
import { fetchEarnings } from '../api/earnings.api';
import type { EarningsRow } from '../lib/summarize';
import { EarningsPage } from './EarningsPage';

vi.mock('../api/earnings.api');
vi.mock('@/features/agenda/api/appointments.api');
vi.mock('@/features/barber/api/barber.api');

const TUESDAY = '2026-11-17';
let rows: EarningsRow[];

const done = (day: string, time: string, price: number): EarningsRow => ({
  starts_at: at(time, day).toISOString(),
  price,
  status: 'DONE',
});
/** Como la base de datos: solo lo que cae en el rango. */
const inRange = ({ start, end }: Range) =>
  rows.filter(({ starts_at }) => new Date(starts_at) >= start && new Date(starts_at) < end);

/** Cambia el estado de una cita, como se hace desde Hoy. */
function MarkDone() {
  const { changeStatus } = useAppointmentStatus();
  return <button onClick={() => changeStatus('cita', 'DONE')}>Marcar</button>;
}

function open(search = '') {
  const page = (
    <>
      <EarningsPage />
      <MarkDone />
    </>
  );
  const router = createMemoryRouter(
    [
      { path: '/app/hoy', element: <p>Pantalla Hoy</p> },
      { path: '/app/ganancias', element: page },
    ],
    { initialEntries: ['/app/hoy', `/app/ganancias${search}`], initialIndex: 1 },
  );
  renderWithProviders(<RouterProvider router={router} />);
  return router;
}

const click = async (name: string) => fireEvent.click(await screen.findByRole('button', { name }));
const total = async () => (await screen.findByText('Total ganado')).nextElementSibling?.textContent;
const stat = (label: string) => screen.getByText(label).nextElementSibling?.textContent;
const bars = async () => within(await screen.findByRole('list')).getAllByRole('listitem');
/** Lo que oye un lector de pantalla. */
const barNames = async () => (await bars()).map((bar) => bar.firstElementChild?.textContent);

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(at('15:00', TUESDAY));
  vi.mocked(fetchBarber).mockResolvedValue(barber);
  rows = [
    // La semana pasada: $80.000 hasta el martes a las 3 p. m., y $500.000 en total.
    done('2026-11-09', '10:00', 80000),
    done('2026-11-10', '16:00', 420000),
    done(MONDAY, '10:00', 27500),
    done(MONDAY, '20:00', 25000),
    done(TUESDAY, '11:00', 47500),
    { ...done(TUESDAY, '12:00', 25000), status: 'NO_SHOW' },
  ];
  vi.mocked(fetchEarnings).mockImplementation(async (range) => inRange(range));
});
afterEach(() => vi.useRealTimers());

describe('escoger el periodo', () => {
  it('abre en la semana actual y pide cada periodo por separado', async () => {
    open();
    expect(await screen.findByText('16 – 22 nov')).toBeInTheDocument();
    expect(await total()).toBe('$100.000');
    expect(vi.mocked(fetchEarnings).mock.calls).toEqual([
      [{ start: at('00:00'), end: at('24:00', '2026-11-22') }],
      [{ start: at('00:00', '2026-11-09'), end: at('24:00', '2026-11-15') }],
    ]);
  });

  it.each([
    ['?vista=dia', 'Martes, 17 de noviembre', '$47.500'],
    ['?vista=mes', 'Noviembre 2026', '$600.000'],
    ['?vista=mes&fecha=2026-10-05', 'Octubre 2026', '$0'],
    ['?vista=año', '16 – 22 nov', '$100.000'],
    ['?vista=dia&fecha=2026-02-30', '16 – 22 nov', '$100.000'],
    ['?vista=mes&fecha=2027-01-10', 'Noviembre 2026', '$600.000'],
  ])('%s muestra "%s" con %s', async (search, title, expected) => {
    open(search);
    expect(await screen.findByText(title)).toBeInTheDocument();
    expect(await total()).toBe(expected);
  });

  it('va hacia atrás, y no pasa del periodo actual', async () => {
    open();
    expect(await screen.findByRole('button', { name: 'Siguiente' })).toBeDisabled();
    await click('Anterior');
    expect(await screen.findByText('9 – 15 nov')).toBeInTheDocument();
    expect(await total()).toBe('$500.000');
    await click('Siguiente');
    expect(screen.getByText('16 – 22 nov')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
  });

  it('"atrás" vuelve a Hoy aunque se haya cambiado de periodo', async () => {
    const router = open();
    await click('Anterior');
    await click('Mes');
    expect(router.state.location.search).toBe('?vista=mes&fecha=2026-11-10');
    await act(() => router.navigate(-1));
    expect(screen.getByText('Pantalla Hoy')).toBeInTheDocument();
  });
});

describe('comparación', () => {
  const comparison = () => screen.queryByText(/que (la|el|ayer)/);

  it('en curso compara hasta la misma altura', async () => {
    open();
    expect(
      await screen.findByText(/25 % más que la semana pasada a esta altura/),
    ).toBeInTheDocument();
  });

  it('una semana terminada compara con la anterior completa', async () => {
    rows.push(done('2026-11-04', '10:00', 625000));
    open('?vista=semana&fecha=2026-11-10');
    expect(await screen.findByText(/20 % menos que la semana anterior/)).toBeInTheDocument();
  });

  it('dice si va igual o casi igual', async () => {
    rows = [done('2026-11-09', '10:00', 100000), done(MONDAY, '10:00', 100000)];
    open();
    expect(await screen.findByText(/^Igual que la semana pasada/)).toBeInTheDocument();
    rows = [done('2026-11-09', '10:00', 100000), done(MONDAY, '10:00', 100300)];
    await click('Marcar');
    expect(await screen.findByText(/^Casi igual que la semana pasada/)).toBeInTheDocument();
  });

  it('sin ganancias antes no compara', async () => {
    rows = [done(MONDAY, '10:00', 25000)];
    open();
    expect(await total()).toBe('$25.000');
    expect(comparison()).not.toBeInTheDocument();
  });

  it('si falla el periodo anterior, se ve el actual sin comparar', async () => {
    vi.mocked(fetchEarnings).mockImplementation(async (range) => {
      if (range.start < at('00:00')) throw new AppError('NETWORK', 'Sin conexión');
      return inRange(range);
    });
    open();
    expect(await total()).toBe('$100.000');
    expect(comparison()).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('barras', () => {
  it('la semana tiene una por día, con su valor completo, y sin domingo si no se ganó', async () => {
    open();
    expect(await barNames()).toEqual([
      'Lunes, 16 de noviembre: $52.500',
      'Martes, 17 de noviembre: $47.500',
      'Miércoles, 18 de noviembre: $0',
      'Jueves, 19 de noviembre: $0',
      'Viernes, 20 de noviembre: $0',
      'Sábado, 21 de noviembre: $0',
    ]);
    const [monday, tuesday, wednesday] = await bars();
    expect(monday).toHaveTextContent('52,5klun');
    expect(within(monday!).getByTestId('bar')).toHaveClass('bg-gold');
    expect(tuesday).toHaveAttribute('aria-current', 'date');
    expect(within(tuesday!).getByTestId('bar')).toHaveClass('bg-red');
    expect(within(wednesday!).queryByTestId('bar')).not.toBeInTheDocument();
  });

  it('el domingo sale si se ganó algo', async () => {
    rows.push(done('2026-11-15', '10:00', 25000));
    open('?vista=semana&fecha=2026-11-10');
    expect((await barNames()).at(-1)).toBe('Domingo, 15 de noviembre: $25.000');
  });

  it('el alto es proporcional a lo ganado', async () => {
    rows = [done(MONDAY, '10:00', 100000), done(TUESDAY, '10:00', 25000)];
    open();
    const heights = (await screen.findAllByTestId('bar')).map((bar) => bar.style.height);
    expect(heights).toEqual([
      expect.stringContaining('calc(1 * '),
      expect.stringContaining('calc(0.25 * '),
    ]);
  });

  it('el mes tiene una por semana', async () => {
    open('?vista=mes');
    expect(await barNames()).toEqual([
      'Domingo, 1 de noviembre: $0',
      '2 – 8 nov: $0',
      '9 – 15 nov: $500.000',
      '16 – 22 nov: $100.000',
      '23 – 29 nov: $0',
      'Lunes, 30 de noviembre: $0',
    ]);
  });

  it('el día no lleva barras ni día más fuerte', async () => {
    open('?vista=dia');
    await total();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByText('Día más fuerte')).not.toBeInTheDocument();
  });
});

describe('datos', () => {
  it('servicios, ticket promedio, día más fuerte y no asistieron', async () => {
    open();
    await total();
    expect(stat('Servicios')).toBe('3');
    expect(stat('Ticket promedio')).toBe('$33.333');
    expect(stat('Día más fuerte')).toBe('Lunes');
    expect(stat('No asistieron')).toBe('1');
  });

  it('en el mes el día más fuerte lleva la fecha', async () => {
    open('?vista=mes');
    await total();
    expect(stat('Día más fuerte')).toBe('mar 10 nov');
  });

  it('un periodo sin citas hechas explica qué suma', async () => {
    rows = [];
    open();
    expect(await total()).toBe('$0');
    expect(screen.getByText(/las que marcas como “Hecho”/)).toBeInTheDocument();
    expect(stat('Ticket promedio')).toBe('—');
    expect(stat('Día más fuerte')).toBe('—');
  });
});

describe('al día', () => {
  it('marcar una cita como hecha sube el total, y deshacerla lo devuelve', async () => {
    open();
    await total();
    const extra = done(TUESDAY, '14:00', 25000);
    vi.mocked(setAppointmentStatus).mockImplementation(async (_id, status) => {
      rows = status === 'DONE' ? [...rows, extra] : rows.filter((row) => row !== extra);
    });
    await click('Marcar');
    expect(await screen.findByText('$125.000')).toBeInTheDocument();
    await click('Deshacer');
    expect(await screen.findByText('$100.000')).toBeInTheDocument();
  });

  it('si no carga dice por qué, deja reintentar y cambiar de periodo', async () => {
    vi.mocked(fetchEarnings).mockRejectedValue(new AppError('NETWORK', 'Sin conexión'));
    open();
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión');
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeEnabled();
    vi.mocked(fetchEarnings).mockImplementation(async (range) => inRange(range));
    await click('Reintentar');
    expect(await total()).toBe('$100.000');
  });
});
