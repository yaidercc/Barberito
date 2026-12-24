import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';

const valid = {
  VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
  VITE_SUPABASE_ANON_KEY: 'clave-publica',
};

describe('parseEnv', () => {
  it('devuelve las variables cuando son válidas', () => {
    expect(parseEnv(valid)).toEqual(valid);
  });

  it('avisa si falta la URL', () => {
    expect(() => parseEnv({ ...valid, VITE_SUPABASE_URL: undefined })).toThrow(/VITE_SUPABASE_URL/);
  });

  it.each([undefined, '', '  '])('avisa si falta la clave (%j)', (key) => {
    expect(() => parseEnv({ ...valid, VITE_SUPABASE_ANON_KEY: key })).toThrow(
      /VITE_SUPABASE_ANON_KEY: falta/,
    );
  });

  it.each(['no-es-una-url', '127.0.0.1:54321', 'localhost:54321'])(
    'avisa si la URL no es válida (%s)',
    (url) => {
      expect(() => parseEnv({ ...valid, VITE_SUPABASE_URL: url })).toThrow(/VITE_SUPABASE_URL/);
    },
  );
});
