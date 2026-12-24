import { QueryClient } from '@tanstack/react-query';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // supabase-js ya reintenta las lecturas; repetirlo aquí demoraría el error unos 30 s.
        retry: false,
        // Por defecto, sin red las consultas quedan en pausa y la pantalla cargaría para siempre.
        networkMode: 'always',
      },
      mutations: { networkMode: 'always' },
    },
  });
}
