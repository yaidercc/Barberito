import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <main className="flex flex-col items-center gap-6 px-5 py-16 text-center">
      <h1 className="font-display text-4xl tracking-wide">No encontramos esta página</h1>
      <Link to="/" className="flex min-h-12 items-center px-5 font-semibold text-gold underline">
        Ir al inicio
      </Link>
    </main>
  );
}
