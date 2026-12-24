const formatter = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });

/** Pesos colombianos: "$25.000". El formato de moneda de Intl deja un espacio después del signo. */
export function formatMoney(amount: number): string {
  return `$${formatter.format(amount)}`;
}
