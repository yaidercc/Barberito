import type { ClientResult } from '@/features/clients/api/clients.api';
import type { ClientSelection } from '@/features/clients/components/ClientPicker';

export interface ClientMatch {
  /** El cliente, si no hay duda de quién es. */
  selection: ClientSelection | null;
  /** Clientes que podrían ser, para que el barbero escoja. */
  options: ClientResult[];
}

const MAX_OPTIONS = 5;

/** Palabras sin tildes ni mayúsculas: "Andrés Mejía" → ["andres", "mejia"]. */
function wordsOf(name: string): string[] {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .split(/[^\p{Letter}\p{Number}]+/u)
    .filter(Boolean);
}

/**
 * Busca a quién se refiere un nombre dicho. Cada palabra debe ser el comienzo de una palabra del
 * cliente: "Ana" no es "Mariana". Si nadie coincide, ofrece a los del mismo primer nombre, porque
 * el apellido se pudo oír mal ("Gomes" por "Gómez").
 */
export function matchClients(name: string | null, clients: ClientResult[]): ClientMatch {
  const spoken = wordsOf(name ?? '');
  if (!name || spoken.length === 0) return { selection: null, options: [] };

  const matches = clients.filter((client) => {
    const words = wordsOf(client.name);
    return spoken.every((part) => words.some((word) => word.startsWith(part)));
  });
  const [first] = matches;
  if (first && matches.length === 1) {
    return { selection: { kind: 'existing', client: first }, options: [] };
  }

  const options =
    matches.length > 0
      ? matches
      : clients.filter((client) => wordsOf(client.name)[0] === spoken[0]);
  if (options.length > 0) return { selection: null, options: options.slice(0, MAX_OPTIONS) };
  return { selection: { kind: 'new', name, phone: '' }, options: [] };
}
