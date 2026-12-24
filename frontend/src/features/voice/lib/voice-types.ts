import type { ClientMatch } from './match-clients';

/** Lo que entendió la IA. Lo que no se dijo viene en null. */
export interface VoiceDraft {
  client_name: string | null;
  service_id: string | null;
  /** YYYY-MM-DD en la zona del barbero. */
  date: string | null;
  /** HH:mm */
  time: string | null;
  notes: string | null;
}

/** Respuesta de la función voice-interpret. */
export type Interpretation =
  | { intent: 'UNKNOWN' }
  | { intent: 'CREATE_APPOINTMENT'; draft: VoiceDraft; confidence: 'high' | 'low' };

/** Una frase entendida, con el cliente ya buscado entre los guardados. */
export interface VoiceResult {
  transcript: string;
  draft: VoiceDraft;
  confidence: 'high' | 'low';
  match: ClientMatch;
}

export const MAX_PHRASE_LENGTH = 500;
