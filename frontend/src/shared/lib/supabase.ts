import { createClient } from '@supabase/supabase-js';
import { parseEnv } from '@/shared/lib/env';
import type { Database } from '@/shared/types/database';

const env = parseEnv(import.meta.env);

/** Único cliente de Supabase de la app. Solo lo usan los archivos api.ts y la autenticación. */
export const supabase = createClient<Database>(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);
