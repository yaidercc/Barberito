import { BarberStripe } from '@/shared/ui/BarberStripe';

/** Página provisional: la reemplaza el router en la fase 3. */
export function App() {
  return (
    <>
      <BarberStripe />
      <main className="px-5 py-8">
        <h1 className="font-display text-6xl tracking-wide">Barber App</h1>
        <p className="mt-2 text-muted">La agenda del barbero, sin soltar la máquina.</p>
      </main>
    </>
  );
}
