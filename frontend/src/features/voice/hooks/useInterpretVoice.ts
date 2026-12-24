import { useCallback, useEffect, useRef } from 'react';
import { searchClients, type ClientResult } from '@/features/clients/api/clients.api';
import type { AppError } from '@/shared/lib/errors';
import { toAppError } from '@/shared/lib/errors';
import { interpretPhrase, voiceUnavailable } from '../api/voice.api';
import { matchClients } from '../lib/match-clients';
import type { VoiceResult } from '../lib/voice-types';

const TIMEOUT_MS = 10_000;

export interface InterpretCallbacks {
  onResult: (result: VoiceResult) => void;
  onUnknown: () => void;
  onError: (error: AppError) => void;
}

/** Interpreta una frase y busca al cliente. Al quitar el componente se cancela, sin avisar. */
export function useInterpretVoice() {
  const current = useRef<AbortController>(null);

  useEffect(() => () => current.current?.abort(), []);

  return useCallback(async (transcript: string, callbacks: InterpretCallbacks) => {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    const { signal } = controller;

    const timer = setTimeout(() => {
      controller.abort();
      callbacks.onError(voiceUnavailable());
    }, TIMEOUT_MS);
    signal.addEventListener('abort', () => clearTimeout(timer));

    /** Entrega el resultado, salvo que ya se haya cancelado o acabado el tiempo. */
    function finish(deliver: () => void) {
      if (signal.aborted) return;
      clearTimeout(timer);
      deliver();
    }

    try {
      const answer = await interpretPhrase(transcript, signal);
      if (answer.intent === 'UNKNOWN') return finish(callbacks.onUnknown);
      const { draft, confidence } = answer;
      const match = matchClients(draft.client_name, await findCandidates(draft.client_name));
      finish(() => callbacks.onResult({ transcript, draft, confidence, match }));
    } catch (error) {
      finish(() => callbacks.onError(toAppError(error)));
    }
  }, []);
}

/** Busca por el nombre completo y por la primera palabra, por si el apellido se oyó mal. */
async function findCandidates(name: string | null): Promise<ClientResult[]> {
  if (!name) return [];
  const texts = new Set([name, name.split(' ', 1).join()]);
  const found = await Promise.all([...texts].map(searchClients));
  return [...new Map(found.flat().map((client) => [client.id, client])).values()];
}
