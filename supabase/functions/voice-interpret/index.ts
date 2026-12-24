import { createClient } from '@supabase/supabase-js';
import type { PhraseContext } from './draft.ts';
import { createHandler } from './handler.ts';
import { interpret } from './interpret.ts';

/** Lee el perfil y los servicios con la sesión del barbero: RLS aplica igual que en la app. */
async function loadContext(authorization: string): Promise<PhraseContext | null> {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } },
  );

  // La clave pública de la app también es un token válido: hay que comprobar que haya un usuario.
  const token = authorization.replace(/^Bearer /i, '');
  const { data: { user } } = await supabase.auth.getUser(token);
  if (!user) return null;

  const [barber, services] = await Promise.all([
    supabase.from('barbers').select('timezone').eq('id', user.id).single(),
    supabase.from('services').select('id, name').eq('is_active', true).order('name'),
  ]);
  if (barber.error) throw barber.error;
  if (services.error) throw services.error;

  return { now: new Date(), timezone: barber.data.timezone, services: services.data };
}

Deno.serve(createHandler({
  loadContext,
  interpret: (transcript, context) =>
    interpret(transcript, context, {
      apiKey: Deno.env.get('GROQ_API_KEY'),
      model: Deno.env.get('VOICE_MODEL'),
    }),
  log: (entry) => console.log(JSON.stringify(entry)),
}));
