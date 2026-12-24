import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from './auth-context';

/**
 * Muestra el panel solo con sesión. Sin ella lleva al inicio de sesión y recuerda la pantalla
 * pedida, salvo que el barbero haya salido a propósito.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isSignedIn, signedOutByUser } = useAuth();
  const location = useLocation();

  if (isSignedIn) return children;
  return <Navigate to="/login" replace state={signedOutByUser ? null : { from: location }} />;
}
