import type { CSSProperties } from 'react';
import type { Enums } from '@/shared/types/database';

export type ServiceColor = Enums<'service_color'>;

/** Color del servicio, para franjas y puntos. */
export function serviceColor(color: ServiceColor): CSSProperties {
  return { backgroundColor: `var(--color-${color})` };
}

/** Fondo oscuro teñido: el texto se lee bien sobre cualquier color. Las citas hechas, más tenue. */
export function serviceTint(color: ServiceColor, isDone: boolean): CSSProperties {
  return {
    backgroundColor: `color-mix(in srgb, var(--color-${color}) ${isDone ? 12 : 28}%, var(--color-card))`,
    borderLeftColor: `var(--color-${color})`,
  };
}
