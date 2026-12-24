import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@/shared/lib/errors';
import { createQueryClient } from '@/shared/lib/query-client';
import * as api from '../api/auth.api';
import { AuthProvider } from './AuthProvider';
import { useAuth } from '../hooks/useAuth';

vi.mock('../api/auth.api');

let emit: (userId: string | null) => void;
let queryClient: QueryClient;

function Status() {
  const { isSignedIn, signedOutByUser, signOut } = useAuth();
  return (
    <>
      <p>{isSignedIn ? 'dentro' : signedOutByUser ? 'salió' : 'fuera'}</p>
      <button onClick={() => void signOut()}>Salir</button>
    </>
  );
}

function renderProvider() {
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Status />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  queryClient = createQueryClient();
  vi.mocked(api.onSessionChange).mockImplementation((listener) => {
    emit = listener;
    return () => {};
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const offline = new AppError('NETWORK', 'Sin conexión');

describe('AuthProvider', () => {
  it('muestra la carga mientras no sabe si hay sesión', () => {
    vi.mocked(api.getSessionUserId).mockReturnValue(new Promise(() => {}));
    renderProvider();
    expect(screen.getByRole('status')).toHaveTextContent('Cargando…');
    expect(screen.queryByText('fuera')).not.toBeInTheDocument();
  });

  it.each([
    ['dentro', 'a'],
    ['fuera', null],
  ])('muestra la app: %s', async (text, userId) => {
    vi.mocked(api.getSessionUserId).mockResolvedValue(userId);
    renderProvider();
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it('si no puede comprobar la sesión, avisa y deja reintentar', async () => {
    vi.mocked(api.getSessionUserId).mockRejectedValueOnce(offline).mockResolvedValue('a');
    renderProvider();
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('dentro')).toBeInTheDocument();
  });

  it('reintenta solo cuando vuelve la conexión', async () => {
    vi.mocked(api.getSessionUserId).mockRejectedValueOnce(offline).mockResolvedValue('a');
    renderProvider();
    await screen.findByRole('alert');
    fireEvent(window, new Event('online'));
    expect(await screen.findByText('dentro')).toBeInTheDocument();
  });

  it('sin red avisa enseguida, sin esperar a que Supabase se rinda', async () => {
    vi.useFakeTimers();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    vi.mocked(api.getSessionUserId).mockReturnValue(new Promise(() => {}));
    renderProvider();
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(screen.getByRole('alert')).toHaveTextContent('Sin conexión');
  });

  it('pasa al inicio de sesión si la sesión deja de ser válida', async () => {
    vi.mocked(api.getSessionUserId).mockResolvedValue('a');
    renderProvider();
    await screen.findByText('dentro');
    act(() => emit(null));
    expect(screen.getByText('fuera')).toBeInTheDocument();
  });

  it('distingue cuando el barbero cierra la sesión', async () => {
    vi.mocked(api.getSessionUserId).mockResolvedValue('a');
    vi.mocked(api.signOut).mockImplementation(async () => emit(null));
    renderProvider();
    fireEvent.click(await screen.findByRole('button', { name: 'Salir' }));
    expect(await screen.findByText('salió')).toBeInTheDocument();
  });

  it.each([
    ['al salir', null],
    ['al cambiar de cuenta', 'b'],
  ])('borra los datos cargados %s', async (_case, next) => {
    vi.mocked(api.getSessionUserId).mockResolvedValue('a');
    renderProvider();
    await screen.findByText('dentro');
    queryClient.setQueryData(['barber'], { name: 'Cuenta A' });
    act(() => emit(next));
    expect(queryClient.getQueryData(['barber'])).toBeUndefined();
  });

  it('conserva los datos cargados cuando solo se renueva la sesión', async () => {
    vi.mocked(api.getSessionUserId).mockResolvedValue('a');
    renderProvider();
    await screen.findByText('dentro');
    queryClient.setQueryData(['barber'], { name: 'Cuenta A' });
    act(() => emit('a'));
    expect(queryClient.getQueryData(['barber'])).toEqual({ name: 'Cuenta A' });
  });
});
