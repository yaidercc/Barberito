import type { ModelAnswer, PhraseContext } from './draft.ts';

/** Miércoles 18 de noviembre de 2026, 2:00 p. m. en Bogotá: el "hoy" de los ejemplos del spec. */
export const CONTEXT: PhraseContext = {
  now: new Date('2026-11-18T19:00:00Z'),
  timezone: 'America/Bogota',
  services: [
    { id: 'barba', name: 'Barba' },
    { id: 'corte', name: 'Corte' },
    { id: 'combo', name: 'Corte + barba' },
  ],
};

export const ANSWER: ModelAnswer = {
  intent: 'CREATE_APPOINTMENT',
  client_name: 'Juan',
  service: 2,
  date: '2026-11-19',
  is_weekday: false,
  time: '04:00',
  notes: null,
  confidence: 'high',
};

export const PHRASE = 'agéndame a Juan mañana a las 4 para corte';
