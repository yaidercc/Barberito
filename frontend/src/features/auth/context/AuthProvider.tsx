import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppError, toAppError } from '@/shared/lib/errors';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Spinner } from '@/shared/ui/Spinner';
import { getSessionUserId, onSessionChange, signOut as apiSignOut } from '../api/auth.api';
import { AuthContext } from './auth-context';

type AuthState =
  | { status: 'loading' }
  | { status: 'error'; error: AppError }
  | { status: 'signed-in' }
  | { status: 'signed-out'; byUser: boolean };

/** Una sesión guardada y vigente responde al instante; si tarda más, es que necesita la red. */
const OFFLINE_NOTICE_MS = 300;

/** Sabe si hay sesión. Mientras lo comprueba, o si no puede, lo muestra en vez de la app. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({ status: 'loading' });
  const userId = useRef<string | null>(null);
  const signingOut = useRef(false);
  /** Cambia con cada comprobación o aviso, para ignorar respuestas viejas. */
  const version = useRef(0);

  const applySession = useCallback(
    (nextUserId: string | null) => {
      version.current += 1;
      // Lo que se cargó con una cuenta no lo puede ver otra.
      if (userId.current !== nextUserId) queryClient.clear();
      userId.current = nextUserId;
      setState(
        nextUserId ? { status: 'signed-in' } : { status: 'signed-out', byUser: signingOut.current },
      );
    },
    [queryClient],
  );

  const checkSession = useCallback(async () => {
    const current = ++version.current;
    const isCurrent = () => version.current === current;

    // Sin red, Supabase tarda unos 25 s en rendirse. El aviso no espera tanto.
    const notice = setTimeout(() => {
      if (!navigator.onLine && isCurrent()) {
        setState({ status: 'error', error: toAppError(null, 0) });
      }
    }, OFFLINE_NOTICE_MS);

    try {
      const nextUserId = await getSessionUserId();
      if (isCurrent()) applySession(nextUserId);
    } catch (error) {
      if (isCurrent()) setState({ status: 'error', error: toAppError(error) });
    } finally {
      clearTimeout(notice);
    }
  }, [applySession]);

  useEffect(() => {
    const unsubscribe = onSessionChange(applySession);
    void checkSession();
    return () => {
      version.current += 1;
      unsubscribe();
    };
  }, [applySession, checkSession]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    void checkSession();
  }, [checkSession]);

  const hasError = state.status === 'error';
  useEffect(() => {
    if (!hasError) return;
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [hasError, retry]);

  const signOut = useCallback(async () => {
    signingOut.current = true;
    try {
      await apiSignOut();
    } finally {
      signingOut.current = false;
    }
  }, []);

  const isSignedIn = state.status === 'signed-in';
  const signedOutByUser = state.status === 'signed-out' && state.byUser;
  const value = useMemo(
    () => ({ isSignedIn, signedOutByUser, signOut }),
    [isSignedIn, signedOutByUser, signOut],
  );

  if (state.status === 'loading') return <Spinner />;
  if (state.status === 'error') {
    return (
      <main className="px-5">
        <ErrorState message={state.error.message} onRetry={retry} />
      </main>
    );
  }
  return <AuthContext value={value}>{children}</AuthContext>;
}
