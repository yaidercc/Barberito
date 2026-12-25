import { useId, type ComponentProps, type ReactNode } from 'react';

/** Sección de Ajustes: título, una acción opcional al lado y una tarjeta con el contenido. */
export function SettingsCard({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="mb-8">
      <div className="mb-3 flex min-h-12 items-center justify-between gap-3">
        <h2 id={titleId} className="font-display text-3xl tracking-wide">
          {title}
        </h2>
        {action}
      </div>
      <div className="overflow-hidden rounded-2xl bg-card">{children}</div>
    </section>
  );
}

/** Fila de una tarjeta que se toca para editar. */
export function SettingsRow({ className = '', ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      // El foco se dibuja por dentro: la tarjeta recorta lo que se sale.
      className={`flex min-h-14 w-full items-center gap-3 px-5 py-3 text-left -outline-offset-2 ${className}`}
      {...props}
    />
  );
}
