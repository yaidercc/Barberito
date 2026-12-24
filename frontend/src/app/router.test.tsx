import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '@/features/auth/api';
import { CalendarPage } from '@/features/calendar/CalendarPage';
import { AppProviders } from './providers';
import { routes } from './router';

vi.mock('@/features/auth/api');
vi.mock('@/features/calendar/CalendarPage', { spy: true });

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

describe('franja de poste', () => {
  it('sale en el inicio de sesión y los lectores de pantalla no la anuncian', async () => {
    renderApp('/login', null);
    await screen.findByRole('button', { name: 'Entrar' });
    expect(screen.getByTestId('barber-stripe')).toHaveAttribute('aria-hidden', 'true');
  });
});
