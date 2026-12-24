import { ModelAnswer, type PhraseContext } from './draft.ts';
import { buildPrompt } from './prompt.ts';

/** Único archivo que conoce al proveedor de IA. Para cambiarlo, basta con reemplazar este. */

const URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = 'openai/gpt-oss-120b';
const TIMEOUT_MS = 8_000;

/** Con strict, la API garantiza esta forma. Exige que todos los campos sean obligatorios. */
const ANSWER_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'intent',
    'client_name',
    'service',
    'date',
    'is_weekday',
    'time',
    'notes',
    'confidence',
  ],
  properties: {
    intent: { type: 'string', enum: ['CREATE_APPOINTMENT', 'UNKNOWN'] },
    client_name: { type: ['string', 'null'] },
    service: { type: ['integer', 'null'] },
    date: { type: ['string', 'null'] },
    is_weekday: { type: 'boolean' },
    time: { type: ['string', 'null'] },
    notes: { type: ['string', 'null'] },
    confidence: { type: 'string', enum: ['high', 'low'] },
  },
};

/** `reason` va al registro, así que nunca lleva la frase ni la respuesta de la IA. */
export class InterpretError extends Error {
  constructor(readonly reason: string) {
    super(reason);
    this.name = 'InterpretError';
  }
}

export interface InterpretOptions {
  apiKey: string | undefined;
  model?: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

/** Le pide a la IA los datos de la frase. Lanza InterpretError si no hay una respuesta útil. */
export async function interpret(
  transcript: string,
  context: PhraseContext,
  options: InterpretOptions,
): Promise<ModelAnswer> {
  if (!options.apiKey) throw new InterpretError('no_key');

  const body = await request(options, {
    model: options.model || DEFAULT_MODEL,
    messages: [
      { role: 'system', content: buildPrompt(context) },
      { role: 'user', content: transcript },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: { name: 'appointment', strict: true, schema: ANSWER_SCHEMA },
    },
    temperature: 0,
    reasoning_effort: 'low',
    include_reasoning: false,
    max_completion_tokens: 1024,
  });

  const choice = body?.choices?.[0];
  if (choice?.finish_reason !== 'stop') throw new InterpretError('incomplete');
  try {
    return ModelAnswer.parse(JSON.parse(choice.message?.content ?? ''));
  } catch {
    throw new InterpretError('invalid_answer');
  }
}

interface Completion {
  choices?: { finish_reason?: string; message?: { content?: string | null } }[];
}

async function request(
  { apiKey, fetch: send = fetch, timeoutMs = TIMEOUT_MS }: InterpretOptions,
  payload: unknown,
): Promise<Completion | null> {
  let response: Response;
  try {
    response = await send(URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.ok) return await response.json();
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError';
    throw new InterpretError(timedOut ? 'timeout' : 'network');
  }
  await response.body?.cancel();
  throw new InterpretError(response.status === 429 ? 'quota' : `http_${response.status}`);
}
