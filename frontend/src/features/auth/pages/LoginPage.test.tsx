import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@/shared/lib/errors';
import { signIn } from '../api/auth.api';
import { AuthContext } from '../context/auth-context';
import { LoginPage } from './LoginPage';

vi.mock('../api/auth.api');

function submit(email: string, password: string) {
  fireEvent.change(screen.getByLabelText('Correo'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
}

beforeEach(() => {
  vi.mocked(signIn).mockReset();
  render(
    <AuthContext value={{ isSignedIn: false, signedOutByUser: false, signOut: vi.fn() }}>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </AuthContext>,
  );
});

describe('LoginPage', () => {
  it('muestra el nombre de la app', () => {
    expect(screen.getByRole('heading', { name: 'El barberito' })).toBeInTheDocument();
  });

  it('envía el correo y la contraseña una sola vez aunque se toque dos veces', async () => {
    vi.mocked(signIn).mockReturnValue(new Promise(() => {}));
    submit('demo@barber.app', 'demo12345');
    fireEvent.click(screen.getByRole('button'));
    expect(await screen.findByRole('button', { name: 'Entrando…' })).toBeDisabled();
    await vi.waitFor(() => expect(signIn).toHaveBeenCalled());
    expect(vi.mocked(signIn).mock.calls).toEqual([['demo@barber.app', 'demo12345']]);
  });

  it.each([
    ['Correo o contraseña incorrectos'],
    ['Sin conexión. Revisa tu internet e intenta de nuevo'],
    ['Demasiados intentos. Espera un momento e intenta de nuevo'],
  ])('muestra "%s" y conserva el correo', async (message) => {
    vi.mocked(signIn).mockRejectedValue(new AppError('X', message));
    submit('demo@barber.app', 'mala');
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByLabelText('Correo')).toHaveValue('demo@barber.app');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  });

  it('señala los campos sin llenar y no envía nada', async () => {
    submit('', '');
    await vi.waitFor(() =>
      expect(screen.getByLabelText('Correo')).toHaveAccessibleDescription('Escribe tu correo'),
    );
    expect(screen.getByLabelText('Contraseña')).toHaveAccessibleDescription(
      'Escribe tu contraseña',
    );
    expect(signIn).not.toHaveBeenCalled();
  });

  it('señala un correo mal escrito', async () => {
    submit('demo@', 'demo12345');
    await vi.waitFor(() =>
      expect(screen.getByLabelText('Correo')).toHaveAccessibleDescription('Revisa tu correo'),
    );
    expect(signIn).not.toHaveBeenCalled();
  });

  it('deja que el gestor de contraseñas reconozca los campos', () => {
    expect(screen.getByLabelText('Correo')).toHaveAttribute('autocomplete', 'username');
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('autocomplete', 'current-password');
  });

  it('no ofrece crear una cuenta', () => {
    expect(screen.queryByText(/registr|crear cuenta/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
