import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { toAppError } from '@/shared/lib/errors';
import { supabase } from '@/shared/lib/supabase';

/**
 * Id del usuario con sesión, o null si no hay.
 * Lanza un AppError si no se pudo comprobar (sin red o servidor caído): la sesión sigue guardada.
 */
export async function getSessionUserId(): Promise<string | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error && isAuthRetryableFetchError(error)) throw toAppError(error);
  return data.session?.user.id ?? null;
}

/** Avisa cada vez que la sesión cambia. Devuelve la función para dejar de escuchar. */
export function onSessionChange(listener: (userId: string | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    // El evento inicial dice "sin sesión" también cuando no hay red: para eso está getSessionUserId.
    if (event !== 'INITIAL_SESSION') listener(session?.user.id ?? null);
  });
  return () => data.subscription.unsubscribe();
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw toAppError(error);
}

/** Cierra la sesión solo en este dispositivo. */
export async function signOut(): Promise<void> {
  // Sin red devuelve un error, pero la sesión del dispositivo ya se borró: no hay nada que avisar.
  await supabase.auth.signOut({ scope: 'local' });
}
