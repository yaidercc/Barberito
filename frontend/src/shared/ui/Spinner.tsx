import { LoaderCircle } from 'lucide-react';

/** Indicador de carga centrado, con texto para lectores de pantalla. */
export function Spinner({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div role="status" className="flex justify-center py-12 text-muted">
      <LoaderCircle aria-hidden="true" className="size-8 animate-spin" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
