import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // La versión nueva espera a que el barbero toque "Actualizar": recargar sola borraría lo que
      // esté escribiendo.
      registerType: 'prompt',
      manifest: {
        name: 'El barberito',
        short_name: 'El barberito',
        description: 'La agenda del barbero',
        lang: 'es-CO',
        id: '/',
        start_url: '/app/hoy',
        display: 'standalone',
        theme_color: '#1A1918',
        background_color: '#1A1918',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Solo los archivos de la app. Sin runtimeCaching, las respuestas de Supabase y de la
        // función de voz van siempre a la red y nunca se guardan.
        globPatterns: ['**/*.{html,js,css,svg,png}'],
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // Si el puerto está ocupado falla, en vez de usar otro que Supabase Auth no conoce.
  server: { port: 5173, strictPort: true },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    // Valores falsos: los tests nunca llegan a una base real ni dependen de .env.local.
    env: {
      VITE_SUPABASE_URL: 'http://supabase.test',
      VITE_SUPABASE_ANON_KEY: 'clave-de-prueba',
    },
  },
});
