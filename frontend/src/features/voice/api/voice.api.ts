import { FunctionsHttpError } from '@supabase/supabase-js';
import { AppError, toAppError } from '@/shared/lib/errors';
import { supabase } from '@/shared/lib/supabase';
import type { Interpretation } from '../lib/voice-types';

/** Le pide a la función los datos de una frase. No agenda nada. */
export async function interpretPhrase(
  transcript: string,
  signal: AbortSignal,
): Promise<Interpretation> {
  const { data, error } = await supabase.functions.invoke<Interpretation>('voice-interpret', {
    body: { transcript },
    signal,
  });
  if (data) return data;
  // Sin respuesta del servidor: no hay conexión.
  if (!(error instanceof FunctionsHttpError)) throw toAppError({ status: 0 });

  const body: unknown = await (error.context as Response).json().catch(() => null);
  if (isErrorBody(body)) throw new AppError(body.code, body.message);
  throw voiceUnavailable();
}

export function voiceUnavailable(): AppError {
  return new AppError('VOICE_UNAVAILABLE', 'La voz no está disponible ahora');
}

function isErrorBody(body: unknown): body is { code: string; message: string } {
  return (
    typeof body === 'object' &&
    body !== null &&
    'code' in body &&
    'message' in body &&
    typeof body.code === 'string' &&
    typeof body.message === 'string'
  );
}
