import type { CSSProperties } from 'react';
import type { Appointment } from './agenda-types';

type ServiceColor = Appointment['service']['color'];

/** Color del servicio, para franjas y puntos. */
export function serviceColor(color: ServiceColor): CSSProperties {
  return { backgroundColor: `var(--color-${color})` };
}

/** Fondo oscuro teñido: el texto crema se lee bien sobre cualquier color de servicio. */
export function serviceTint(color: ServiceColor): CSSProperties {
  return {
    backgroundColor: `color-mix(in srgb, var(--color-${color}) 28%, var(--color-card))`,
    borderLeftColor: `var(--color-${color})`,
  };
}
