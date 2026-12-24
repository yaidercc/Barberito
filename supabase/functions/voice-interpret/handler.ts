import { corsHeaders } from '@supabase/supabase-js/cors';
import { z } from 'zod';
import { type ModelAnswer, type PhraseContext, toInterpretation } from './draft.ts';
import { InterpretError } from './interpret.ts';

const RequestBody = z.object({ transcript: z.string().trim().min(1).max(500) });

const ERRORS = {
  VALIDATION_ERROR: [400, 'Escribe o di una frase de máximo 500 caracteres'],
  UNAUTHORIZED: [401, 'Inicia sesión de nuevo'],
  VOICE_UNAVAILABLE: [503, 'La voz no está disponible ahora'],
} as const;

export interface HandlerDeps {
  /** Datos del barbero de la sesión, o null si no hay una sesión válida. */
  loadContext: (authorization: string) => Promise<PhraseContext | null>;
  interpret: (transcript: string, context: PhraseContext) => Promise<ModelAnswer>;
  /** Nunca recibe la frase ni los datos que salieron de ella. */
  log: (entry: Record<string, string | number>) => void;
}

/** Recibe una frase y devuelve los datos de la cita. No agenda ni guarda nada. */
export function createHandler({ loadContext, interpret, log }: HandlerDeps) {
  return async (request: Request): Promise<Response> => {
    if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    const startedAt = Date.now();
    const finish = (response: Response, entry: Record<string, string>) => {
      log({ ...entry, ms: Date.now() - startedAt });
      return response;
    };

    const body = RequestBody.safeParse(await request.json().catch(() => null));
    if (!body.success) return finish(fail('VALIDATION_ERROR'), { error: 'validation' });

    try {
      const authorization = request.headers.get('Authorization');
      const context = authorization && await loadContext(authorization);
      if (!context) return finish(fail('UNAUTHORIZED'), { error: 'unauthorized' });

      const answer = await interpret(body.data.transcript, context);
      const result = toInterpretation(answer, body.data.transcript, context);
      return finish(Response.json(result, { headers: corsHeaders }), {
        intent: result.intent,
        ...(result.intent === 'CREATE_APPOINTMENT' && { confidence: result.confidence }),
      });
    } catch (error) {
      const reason = error instanceof InterpretError ? error.reason : 'unexpected';
      return finish(fail('VOICE_UNAVAILABLE'), { error: reason });
    }
  };
}

function fail(code: keyof typeof ERRORS): Response {
  const [status, message] = ERRORS[code];
  return Response.json({ code, message }, { status, headers: corsHeaders });
}
