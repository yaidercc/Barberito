import type { DateKey } from './dates';

/** Claves de la caché de React Query, en un solo lugar para poder invalidarlas. */
export const queryKeys = {
  barber: ['barber'] as const,
  services: ['services'] as const,
  agenda: {
    all: ['agenda'] as const,
    range: (from: DateKey, to: DateKey) => ['agenda', from, to] as const,
  },
  slots: {
    all: ['slots'] as const,
    of: (serviceId: string, date: DateKey, movingId?: string) =>
      ['slots', serviceId, date, movingId] as const,
  },
  clients: {
    all: ['clients'] as const,
    search: (text: string) => ['clients', text] as const,
  },
};
