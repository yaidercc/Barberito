import { z } from 'zod';

const envSchema = z.object({
  VITE_SUPABASE_URL: z.url({
    protocol: /^https?$/,
    error: 'debe ser una URL, por ejemplo http://127.0.0.1:54321',
  }),
  VITE_SUPABASE_ANON_KEY: z.string({ error: 'falta' }).trim().min(1, 'falta'),
});

export type Env = z.infer<typeof envSchema>;

/** Valida las variables de entorno y falla con un mensaje que dice cuál corregir. */
export function parseEnv(vars: Record<string, unknown>): Env {
  const result = envSchema.safeParse(vars);
  if (result.success) return result.data;

  const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Revisa frontend/.env.local. ${problems.join('; ')}`);
}
