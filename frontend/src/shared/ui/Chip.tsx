import type { ComponentProps } from 'react';

/** Opción que se escoge con un toque, dentro de un grupo. */
export function Chip({
  selected,
  className = '',
  ...props
}: ComponentProps<'button'> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`min-h-12 rounded-xl border px-3 ${selected ? 'border-cream bg-cream font-semibold text-ink' : 'border-line bg-card-2 text-cream'} ${className}`}
      {...props}
    />
  );
}
