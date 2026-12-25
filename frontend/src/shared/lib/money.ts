const formatter = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });

/** Pesos colombianos: "$25.000". El formato de moneda de Intl deja un espacio después del signo. */
export function formatMoney(amount: number): string {
  return `$${formatter.format(amount)}`;
}

const shortFormatter = new Intl.NumberFormat('es-CO', { maximumSignificantDigits: 3 });

/** Para espacios pequeños, sin el signo y con hasta tres cifras: "125k", "27,5k", "1,25M". */
export function formatShortMoney(amount: number): string {
  // Se redondea antes de escoger la unidad: 999.999 es "1M", no "1.000k".
  const rounded = Number(amount.toPrecision(3));
  if (rounded >= 1_000_000) return `${shortFormatter.format(rounded / 1_000_000)}M`;
  if (rounded >= 1_000) return `${shortFormatter.format(rounded / 1_000)}k`;
  return formatter.format(amount);
}
