import { assert, assertEquals } from '@std/assert';
import { createHandler, type HandlerDeps } from './handler.ts';
import { interpret, type InterpretOptions } from './interpret.ts';
import { ANSWER, CONTEXT, PHRASE } from './test-data.ts';

/** Respuesta de Groq con la forma real. */
const groq = (content: unknown = ANSWER, finish_reason = 'stop') => () =>
  Promise.resolve(
    Response.json({ choices: [{ finish_reason, message: { content: JSON.stringify(content) } }] }),
  );

interface Setup extends Partial<HandlerDeps> {
  groq?: typeof fetch;
  options?: Partial<InterpretOptions>;
  body?: unknown;
  headers?: HeadersInit;
}

async function call({ groq: send = groq(), options, body, headers, ...deps }: Setup = {}) {
  const logs: unknown[] = [];
  let aiCalls = 0;
  const handler = createHandler({
    loadContext: () => Promise.resolve(CONTEXT),
    interpret: (transcript, context) =>
      interpret(transcript, context, {
        apiKey: 'clave',
        fetch: (...args) => {
          aiCalls++;
          return send(...args);
        },
        ...options,
      }),
    log: (entry) => logs.push(entry),
    ...deps,
  });
  const response = await handler(
    new Request('http://localhost', {
      method: 'POST',
      headers: headers ?? { Authorization: 'Bearer sesion' },
      body: JSON.stringify(body ?? { transcript: PHRASE }),
    }),
  );
  return { status: response.status, body: await response.json(), logs, aiCalls };
}

Deno.test('devuelve el borrador', async () => {
  const { status, body } = await call();
  assertEquals(status, 200);
  assertEquals(body.draft, {
    client_name: 'Juan',
    service_id: 'corte',
    date: '2026-11-19',
    time: '16:00',
    notes: null,
  });
});

Deno.test('le envía a la IA la frase y pide el formato estricto', async () => {
  let sent: Record<string, unknown> = {};
  let authorization: string | null = null;
  await call({
    groq: (_url, init) => {
      sent = JSON.parse(String(init?.body));
      authorization = new Headers(init?.headers).get('Authorization');
      return groq()();
    },
  });
  assertEquals(authorization, 'Bearer clave');
  assertEquals(sent.model, 'openai/gpt-oss-120b');
  assertEquals((sent.messages as unknown[])[1], { role: 'user', content: PHRASE });
  assertEquals(
    (sent.response_format as { json_schema: { strict: boolean } }).json_schema.strict,
    true,
  );
});

Deno.test('400 si la frase falta, está vacía o es muy larga', async () => {
  for (const body of [{}, { transcript: '  ' }, { transcript: 'a'.repeat(501) }, 'texto', []]) {
    const result = await call({ body });
    assertEquals([result.status, result.body.code], [400, 'VALIDATION_ERROR']);
    assertEquals(result.aiCalls, 0);
  }
  assertEquals((await call({ body: { transcript: 'a'.repeat(500) } })).status, 200);
});

Deno.test('401 sin sesión, y no llama a la IA', async () => {
  for (const setup of [{ headers: {} }, { loadContext: () => Promise.resolve(null) }]) {
    const { status, body, aiCalls } = await call(setup);
    assertEquals([status, body.code, aiCalls], [401, 'UNAUTHORIZED', 0]);
  }
});

const down = (status: number) => () => Promise.resolve(new Response(PHRASE, { status }));
const failures: [name: string, reason: string, setup: Setup][] = [
  ['sin clave', 'no_key', { options: { apiKey: undefined } }],
  ['cupo agotado', 'quota', { groq: down(429) }],
  ['la IA falla', 'http_500', { groq: down(500) }],
  ['sin conexión con la IA', 'network', { groq: () => Promise.reject(new TypeError(PHRASE)) }],
  ['respuesta cortada', 'incomplete', { groq: groq(ANSWER, 'length') }],
  ['respuesta con otra forma', 'invalid_answer', { groq: groq({ nombre: 'Juan' }) }],
  ['falla la base de datos', 'unexpected', { loadContext: () => Promise.reject(new Error('x')) }],
  ['tarda demasiado', 'timeout', {
    options: { timeoutMs: 20 },
    groq: (_url, init) =>
      new Promise((_, reject) =>
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
      ),
  }],
];
for (const [name, reason, setup] of failures) {
  Deno.test(`503 si ${name}`, async () => {
    const { status, body, logs } = await call(setup);
    assertEquals([status, body.code], [503, 'VOICE_UNAVAILABLE']);
    assertEquals(body.message, 'La voz no está disponible ahora');
    assertEquals((logs[0] as { error: string }).error, reason);
  });
}

Deno.test('el registro no lleva la frase ni los datos que salieron de ella', async () => {
  const setups = [{}, { body: { transcript: '' } }, ...failures.map(([, , setup]) => setup)];
  for (const setup of setups) {
    const { logs } = await call(setup);
    assertEquals(logs.length, 1);
    assert(!/juan|agénda|corte|mañana|2026/i.test(JSON.stringify(logs)), JSON.stringify(logs));
  }
});

Deno.test('responde a la consulta previa del navegador (CORS)', async () => {
  const handler = createHandler({
    loadContext: () => Promise.resolve(null),
    interpret: () => Promise.resolve(ANSWER),
    log: () => {},
  });
  const response = await handler(new Request('http://localhost', { method: 'OPTIONS' }));
  assertEquals(response.status, 200);
  assertEquals(response.headers.get('Access-Control-Allow-Origin'), '*');
  await response.body?.cancel();
});
