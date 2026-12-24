import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'aria-label' | 'children'> {
  icon: LucideIcon;
  /** Nombre para lectores de pantalla: el botón no tiene texto. */
  label: string;
}

export function IconButton({ icon: Icon, label, className = '', ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`flex size-12 shrink-0 items-center justify-center rounded-xl bg-card-2 disabled:opacity-50 ${className}`}
      {...props}
    >
      <Icon aria-hidden="true" className="size-5" />
    </button>
  );
}
