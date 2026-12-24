import { createContext, use } from 'react';

export interface ToastOptions {
  message: string;
  action?: { label: string; onClick: () => void };
}

/** Muestra un aviso; reemplaza el que haya. */
export type ShowToast = (toast: ToastOptions) => void;

export const ToastContext = createContext<ShowToast | null>(null);

export function useToast(): ShowToast {
  const showToast = use(ToastContext);
  if (!showToast) throw new Error('useToast se debe usar dentro de ToastProvider');
  return showToast;
}
