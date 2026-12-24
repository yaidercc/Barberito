import { createContext } from 'react';

export interface AuthContextValue {
  isSignedIn: boolean;
  /** El barbero cerró la sesión a propósito, no se venció. */
  signedOutByUser: boolean;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
