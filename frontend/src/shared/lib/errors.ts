import type { PostgrestSingleResponse } from '@supabase/supabase-js';

/** Error listo para mostrar: `message` siempre es un texto en español para el barbero. */
export class AppError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }
}

const UNKNOWN = ['UNKNOWN', 'Algo salió mal, intenta de nuevo'] as const;
const NETWORK = ['NETWORK', 'Sin conexión. Revisa tu internet e intenta de nuevo'] as const;

/** Códigos de Postgres, PostgREST y Supabase Auth que la app sabe explicar. */
const KNOWN_ERRORS = new Map<string, readonly [code: string, message: string]>([
  ['23P01', ['SLOT_TAKEN', 'Ese horario ya no está disponible']],
  ['42501', ['UNAUTHORIZED', 'No tienes permiso']],
  ['PGRST116', ['NOT_FOUND', 'No encontramos ese registro']],
  ['invalid_credentials', ['INVALID_CREDENTIALS', 'Correo o contraseña incorrectos']],
  [
    'over_request_rate_limit',
    ['TOO_MANY_ATTEMPTS', 'Demasiados intentos. Espera un momento e intenta de nuevo'],
  ],
]);

interface ErrorFields {
  code?: unknown;
  message?: unknown;
  details?: unknown;
  status?: unknown;
}

/**
 * Convierte cualquier error en un AppError.
 * `status` es el código HTTP cuando no viene dentro del error, como en las consultas.
 */
export function toAppError(error: unknown, status?: number): AppError {
  if (error instanceof AppError) return error;

  const fields: ErrorFields = typeof error === 'object' && error !== null ? error : {};

  // Status 0: la solicitud no llegó. El texto del error cambia en cada navegador.
  if ((status ?? fields.status) === 0) return new AppError(...NETWORK);

  // P0001: error de negocio de nuestras funciones SQL, con el código en message.
  if (fields.code === 'P0001' && typeof fields.message === 'string') {
    const message = typeof fields.details === 'string' && fields.details;
    return new AppError(fields.message, message || UNKNOWN[1]);
  }

  return new AppError(...(KNOWN_ERRORS.get(String(fields.code)) ?? UNKNOWN));
}

/** Devuelve los datos de una consulta de Supabase o lanza un AppError. */
export function unwrap<T>(response: PostgrestSingleResponse<T>): T {
  if (response.error) throw toAppError(response.error, response.status);
  return response.data;
}
