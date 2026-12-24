import type { LucideIcon } from 'lucide-react';

/** Pantalla o sección que todavía no tiene nada que mostrar. */
export function EmptyState({ icon: Icon, message }: { icon: LucideIcon; message: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center text-muted">
      <Icon aria-hidden="true" className="size-10" />
      <p>{message}</p>
    </div>
  );
}
