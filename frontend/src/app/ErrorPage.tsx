import { Button } from '@/shared/ui/Button';

/** Reemplaza la pantalla cuando algo falla al mostrarla, para no dejarla en blanco. */
export function ErrorPage() {
  return (
    <main className="flex flex-col items-center gap-6 px-5 py-16 text-center">
      <h1 className="font-display text-4xl tracking-wide">Algo salió mal</h1>
      <Button onClick={() => window.location.reload()}>Recargar</Button>
    </main>
  );
}
