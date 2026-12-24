import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth';

/**
 * Muestra el panel solo con sesión. Sin ella lleva al inicio de sesión y recuerda la pantalla
 * pedida, salvo que el barbero haya salido a propósito.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isSignedIn, signedOutByUser } = useAuth();
  const location = useLocation();

  if (isSignedIn) return children;
  return (
    <Navigate
      // Navigate redirige una sola vez. Con la key vuelve a hacerlo si el barbero toca "atrás"
      // antes de que se dibuje el inicio de sesión; sin ella la pantalla quedaría en blanco.
      key={location.key}
      to="/login"
      replace
      state={signedOutByUser ? null : { from: location }}
    />
  );
}
