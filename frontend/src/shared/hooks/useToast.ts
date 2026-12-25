import { createContext, use } from 'react';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  message: string;
  /** Con más de una, van en una fila debajo del mensaje. */
  actions?: ToastAction[];
}

/** Muestra un aviso; reemplaza el que haya. */
export type ShowToast = (toast: ToastOptions) => void;

export const ToastContext = createContext<ShowToast | null>(null);

export function useToast(): ShowToast {
  const showToast = use(ToastContext);
  if (!showToast) throw new Error('useToast se debe usar dentro de ToastProvider');
  return showToast;
}
