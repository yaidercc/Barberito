import type { ComponentProps } from 'react';

interface SwitchProps extends Omit<ComponentProps<'input'>, 'type' | 'role'> {
  label: string;
}

/** Interruptor de encendido y apagado. Toda la fila se puede tocar. */
export function Switch({ label, ...props }: SwitchProps) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 font-semibold">
      {label}
      <input
        type="checkbox"
        role="switch"
        className="relative h-8 w-14 shrink-0 cursor-pointer appearance-none rounded-full border border-faint bg-card-2 transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-6.5 before:rounded-full before:bg-cream before:transition-transform checked:border-green checked:bg-green checked:before:translate-x-6"
        {...props}
      />
    </label>
  );
}
