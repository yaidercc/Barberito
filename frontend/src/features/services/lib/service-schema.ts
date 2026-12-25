import { z } from 'zod';
import { formatMoney } from '@/shared/lib/money';
import type { ServiceColor } from './service-color';

const MAX_PRICE = 9_999_999;

export const SERVICE_COLORS: { value: ServiceColor; label: string }[] = [
  { value: 'red', label: 'Rojo' },
  { value: 'blue', label: 'Azul' },
  { value: 'gold', label: 'Dorado' },
  { value: 'green', label: 'Verde' },
  { value: 'purple', label: 'Morado' },
];

/** Para comparar nombres: sin tildes, mayúsculas ni espacios de más. */
const normalizeName = (name: string) =>
  name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/** Texto de un campo a número entero. `ignored` son los signos que se pueden escribir de más. */
const wholeNumber = (required: string, ignored = /\s/g) =>
  z
    .string()
    .transform((text) => text.replace(ignored, ''))
    .pipe(z.string().min(1, required).regex(/^\d+$/, 'Escribe solo números'))
    .transform(Number);

/**
 * Formulario de un servicio, con los mismos límites que la base de datos.
 * `takenNames` son los de los demás servicios: con dos iguales, la voz no sabría cuál escoger.
 */
export function serviceSchema(takenNames: string[]) {
  const taken = new Set(takenNames.map(normalizeName));
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, 'Escribe el nombre')
      .min(2, 'Escribe al menos 2 letras')
      .max(80, 'Escribe máximo 80 letras')
      .refine((name) => !taken.has(normalizeName(name)), 'Ya tienes un servicio con ese nombre'),
    duration_min: wholeNumber('Escribe la duración').pipe(
      z
        .number()
        .min(5, 'Debe durar entre 5 y 480 minutos')
        .max(480, 'Debe durar entre 5 y 480 minutos')
        .multipleOf(5, 'Escribe la duración de 5 en 5 minutos'),
    ),
    price: wholeNumber('Escribe el precio', /[\s.$]/g).pipe(
      z.number().max(MAX_PRICE, `El precio puede ser hasta ${formatMoney(MAX_PRICE)}`),
    ),
    color: z.enum(['red', 'blue', 'gold', 'green', 'purple']),
  });
}
