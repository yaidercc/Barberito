import { createContext, use } from 'react';

export interface AuthContextValue {
  isSignedIn: boolean;
  /** El barbero cerró la sesión a propósito, no se venció. */
  signedOutByUser: boolean;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth se debe usar dentro de AuthProvider');
  return value;
}
