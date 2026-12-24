import { describe, expect, it } from 'vitest';
import { AppError, toAppError, unwrap } from './errors';

describe('toAppError', () => {
  it.each([
    ['cruce de citas', { code: '23P01' }, 'SLOT_TAKEN', 'Ese horario ya no está disponible'],
    ['sin permiso', { code: '42501' }, 'UNAUTHORIZED', 'No tienes permiso'],
    ['sin fila', { code: 'PGRST116' }, 'NOT_FOUND', 'No encontramos ese registro'],
    [
      'clave incorrecta',
      { code: 'invalid_credentials', status: 400 },
      'INVALID_CREDENTIALS',
      'Correo o contraseña incorrectos',
    ],
    [
      'demasiados intentos',
      { code: 'over_request_rate_limit', status: 429 },
      'TOO_MANY_ATTEMPTS',
      'Demasiados intentos. Espera un momento e intenta de nuevo',
    ],
    [
      'sin red en Auth',
      { name: 'AuthRetryableFetchError', status: 0, message: 'Failed to fetch' },
      'NETWORK',
      'Sin conexión. Revisa tu internet e intenta de nuevo',
    ],
    [
      'código desconocido',
      { code: '99999', message: 'relation does not exist' },
      'UNKNOWN',
      'Algo salió mal, intenta de nuevo',
    ],
    ['texto suelto', 'boom', 'UNKNOWN', 'Algo salió mal, intenta de nuevo'],
    ['null', null, 'UNKNOWN', 'Algo salió mal, intenta de nuevo'],
  ])('%s', (_case, error, code, message) => {
    expect(toAppError(error)).toMatchObject({ code, message });
  });

  it('usa el código y el mensaje que envía la base de datos', () => {
    const error = { code: 'P0001', message: 'IN_THE_PAST', details: 'Esa hora ya pasó' };
    expect(toAppError(error)).toMatchObject({ code: 'IN_THE_PAST', message: 'Esa hora ya pasó' });
  });

  it('no muestra el código si la base de datos no envía mensaje', () => {
    const error = { code: 'P0001', message: 'IN_THE_PAST', details: null };
    expect(toAppError(error).message).toBe('Algo salió mal, intenta de nuevo');
  });

  it('no cambia un AppError', () => {
    const error = new AppError('NETWORK', 'Sin conexión');
    expect(toAppError(error)).toBe(error);
  });
});

describe('unwrap', () => {
  it('devuelve los datos', () => {
    const response = { data: 5, error: null, count: null, status: 200, statusText: 'OK' } as const;
    expect(unwrap({ ...response, success: true })).toBe(5);
  });

  it('reconoce la falta de red por el status de la respuesta', () => {
    const response = {
      data: null,
      error: { code: '', message: 'TypeError: Failed to fetch', details: '', hint: '' },
      count: null,
      status: 0,
      statusText: '',
    };
    expect(() => unwrap(response as unknown as Parameters<typeof unwrap>[0])).toThrow(
      'Sin conexión. Revisa tu internet e intenta de nuevo',
    );
  });
});
