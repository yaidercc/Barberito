import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { flushSync } from 'react-dom';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAgenda } from '@/features/agenda/api/agenda.api';
import * as authApi from '@/features/auth/api/auth.api';
import { fetchBarber } from '@/features/barber/api/barber.api';
import { CalendarPage } from '@/features/calendar/pages/CalendarPage';
import { fetchEarnings } from '@/features/earnings/api/earnings.api';
import { fetchAllServices } from '@/features/services/api/services.api';
import { fetchWorkingHours } from '@/features/settings/api/working-hours.api';
import { AppError } from '@/shared/lib/errors';
import { AppProviders } from './providers';
import { routes } from './router';

vi.mock('@/features/agenda/api/agenda.api');
vi.mock('@/features/auth/api/auth.api');
vi.mock('@/features/barber/api/barber.api');
vi.mock('@/features/earnings/api/earnings.api');
vi.mock('@/features/calendar/pages/CalendarPage', { spy: true });
vi.mock('@/features/services/api/services.api');
vi.mock('@/features/settings/api/working-hours.api');

const barber = {
  id: 'a',
  name: 'Juan Pérez',
  shop_name: 'Barbería Cabrera',
  timezone: 'America/Bogota',
  slot_interval_min: 15,
  confirmation_note: '',
};

let emit: (userId: string | null) => void;

function renderApp(path: string, userId: string | null = 'a') {
  vi.mocked(authApi.getSessionUserId).mockResolvedValue(userId);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

const url = (router: ReturnType<typeof renderApp>) =>
  router.state.location.pathname + router.state.location.search;

beforeEach(() => {
  vi.mocked(fetchBarber).mockReset().mockResolvedValue(barber);
  vi.mocked(CalendarPage).mockReset();
  vi.mocked(fetchAgenda).mockResolvedValue({ workingHours: [], appointments: [], timeOff: [] });
  vi.mocked(fetchAllServices).mockResolvedValue([]);
  vi.mocked(fetchEarnings).mockResolvedValue([]);
  vi.mocked(fetchWorkingHours).mockResolvedValue([]);
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.mocked(authApi.onSessionChange).mockImplementation((listener) => {
    emit = listener;
    return () => {};
  });
});

describe('acceso', () => {
  it.each(['/', '/app', '/app/hoy', '/app/ajustes'])(
    'sin sesión, %s lleva al inicio de sesión',
    async (path) => {
      const router = renderApp(path, null);
      expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
      expect(router.state.location.pathname).toBe('/login');
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    },
  );

  it.each(['/', '/app', '/login'])('con sesión, %s lleva a Hoy', async (path) => {
    const router = renderApp(path);
    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeInTheDocument();
    expect(url(router)).toBe('/app/hoy');
  });

  it('después de entrar vuelve a la pantalla pedida', async () => {
    const router = renderApp('/app/calendario?vista=semana', null);
    await screen.findByRole('button', { name: 'Entrar' });
    act(() => emit('a'));
    expect(await screen.findByRole('heading', { name: 'Calendario' })).toBeInTheDocument();
    expect(url(router)).toBe('/app/calendario?vista=semana');
  });
});

describe('barra de navegación', () => {
  it('muestra las cuatro pantallas en orden y marca la actual', async () => {
    renderApp('/app/hoy');
    const links = within(await screen.findByRole('navigation')).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Hoy',
      'Calendario',
      'Ganancias',
      'Ajustes',
    ]);
    expect(links.map((link) => link.getAttribute('aria-current'))).toEqual([
      'page',
      null,
      null,
      null,
    ]);
  });

  it('cambia de pantalla y permite volver atrás', async () => {
    const router = renderApp('/app/hoy');
    fireEvent.click(await screen.findByRole('link', { name: 'Ajustes' }));
    expect(await screen.findByRole('heading', { name: 'Ajustes' })).toBeInTheDocument();
    expect(url(router)).toBe('/app/ajustes');
    expect(screen.getByRole('link', { name: 'Ajustes' })).toHaveAttribute('aria-current', 'page');

    await act(() => router.navigate(-1));
    expect(url(router)).toBe('/app/hoy');
  });
});

describe('fallos', () => {
  it.each([
    ['sin sesión', null],
    ['con sesión', 'a'],
  ])('una dirección inexistente lo dice y ofrece ir al inicio (%s)', async (_case, userId) => {
    renderApp('/registro', userId);
    expect(
      await screen.findByRole('heading', { name: 'No encontramos esta página' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/');
  });

  it('si una pantalla falla al mostrarse, no queda en blanco', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(CalendarPage).mockImplementation(() => {
      throw new Error('boom');
    });
    renderApp('/app/calendario');
    expect(await screen.findByRole('heading', { name: 'Algo salió mal' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recargar' })).toBeInTheDocument();
  });
});

describe('perfil', () => {
  const offline = new AppError('NETWORK', 'Sin conexión. Revisa tu internet e intenta de nuevo');

  it('Hoy muestra la fecha del barbero, no la del celular', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-25T01:00:00Z') });
    try {
      renderApp('/app/hoy');
      expect(await screen.findByText('Jueves, 24 de diciembre')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('muestra que está cargando', async () => {
    vi.mocked(fetchBarber).mockReturnValue(new Promise(() => {}));
    renderApp('/app/hoy');
    await screen.findByRole('navigation');
    expect(screen.getByText('Cargando…')).toBeInTheDocument();
  });

  it('si falla la carga dice por qué, deja reintentar y la barra sigue funcionando', async () => {
    vi.mocked(fetchBarber).mockRejectedValueOnce(offline);
    renderApp('/app/hoy');
    expect(await screen.findByRole('alert')).toHaveTextContent(offline.message);
    expect(screen.getByRole('navigation')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeInTheDocument();
  });

  it('Ajustes muestra el nombre y la barbería', async () => {
    renderApp('/app/ajustes');
    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument();
    expect(screen.getByText('Barbería Cabrera')).toBeInTheDocument();
  });

  it('cerrar sesión lleva al inicio de sesión, y al volver a entrar se llega a Hoy', async () => {
    vi.mocked(authApi.signOut).mockImplementation(async () => emit(null));
    const router = renderApp('/app/ajustes');
    fireEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }));
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.queryByText('Juan Pérez')).not.toBeInTheDocument();
    act(() => emit('a'));
    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeInTheDocument();
    expect(url(router)).toBe('/app/hoy');
  });

  it('volver atrás antes de que se dibuje el inicio de sesión no deja la pantalla en blanco', async () => {
    vi.mocked(authApi.signOut).mockImplementation(async () => flushSync(() => emit(null)));
    const router = renderApp('/app/hoy');
    fireEvent.click(await screen.findByRole('link', { name: 'Ajustes' }));
    await screen.findByText('Juan Pérez');
    // Dentro de act, React deja pendiente el dibujo del inicio de sesión.
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
      await vi.waitFor(() => expect(router.state.location.pathname).toBe('/login'));
      await router.navigate(-1);
    });
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('se puede cerrar sesión aunque el perfil no cargue', async () => {
    vi.mocked(fetchBarber).mockRejectedValue(offline);
    renderApp('/app/ajustes');
    await screen.findByRole('alert');
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeEnabled();
  });

  it('si un bloque de Ajustes no carga, los demás siguen sirviendo', async () => {
    vi.mocked(fetchAllServices).mockRejectedValue(offline);
    vi.mocked(fetchWorkingHours).mockRejectedValue(offline);
    renderApp('/app/ajustes');
    await vi.waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(2));
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeEnabled();
  });

  it('otra cuenta no ve los datos de la anterior', async () => {
    renderApp('/app/ajustes');
    await screen.findByText('Juan Pérez');
    vi.mocked(fetchBarber).mockResolvedValue({ ...barber, id: 'b', name: 'Luis Díaz' });
    act(() => emit(null));
    act(() => emit('b'));
    expect(await screen.findByText('Luis Díaz')).toBeInTheDocument();
    expect(screen.queryByText('Juan Pérez')).not.toBeInTheDocument();
  });
});

describe('franja de poste', () => {
  it('sale en el inicio de sesión y los lectores de pantalla no la anuncian', async () => {
    renderApp('/login', null);
    await screen.findByRole('button', { name: 'Entrar' });
    expect(screen.getByTestId('barber-stripe')).toHaveAttribute('aria-hidden', 'true');
  });
});

it.each(['hoy', 'calendario', 'ganancias', 'ajustes'])(
  'el micrófono está en la pantalla %s y abre el panel de voz',
  async (screenName) => {
    renderApp(`/app/${screenName}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Agendar por voz' }));
    expect(await screen.findByRole('dialog', { name: 'Agendar por voz' })).toBeInTheDocument();
  },
);
