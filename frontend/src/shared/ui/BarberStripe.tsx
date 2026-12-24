/** Franja decorativa de poste de barbero. Va en el borde superior de cada pantalla. */
export function BarberStripe() {
  return (
    <div
      aria-hidden="true"
      data-testid="barber-stripe"
      className="sticky top-0 z-20 h-1.5 bg-barber-stripe"
    />
  );
}
