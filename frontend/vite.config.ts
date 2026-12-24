import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // Si el puerto está ocupado falla, en vez de usar otro que Supabase Auth no conoce.
  server: { port: 5173, strictPort: true },
});
