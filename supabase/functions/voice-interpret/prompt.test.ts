import { assert, assertEquals, assertStringIncludes } from '@std/assert';
import { buildPrompt } from './prompt.ts';
import { CONTEXT } from './test-data.ts';

Deno.test('lleva la fecha, el calendario y los servicios numerados', () => {
  const prompt = buildPrompt(CONTEXT);
  assertStringIncludes(prompt, 'AHORA: miércoles 2026-11-18, 14:00.');
  assertStringIncludes(prompt, 'hoy, miércoles = 2026-11-18\nmañana, jueves = 2026-11-19\n');
  assertStringIncludes(prompt, 'pasado mañana, viernes = 2026-11-20\nsábado = 2026-11-21\n');
  assertStringIncludes(prompt, '\nmiércoles = 2026-11-25\n');
  assertStringIncludes(prompt, '\nmiércoles = 2026-12-02\n');
  assertStringIncludes(prompt, '1 = Barba\n2 = Corte\n3 = Corte + barba\n');
  assertEquals(prompt.match(/= \d{4}-\d{2}-\d{2}/g)?.length, 15);
});

Deno.test('de noche usa el día del barbero y no el de UTC', () => {
  const prompt = buildPrompt({ ...CONTEXT, now: new Date('2026-11-19T01:30:00Z') });
  assertStringIncludes(prompt, 'AHORA: miércoles 2026-11-18, 20:30.');
});

Deno.test('no lleva ids ni datos de clientes', () => {
  const secret = { ...CONTEXT, clients: ['Mateo López'], phone: '+573001234567' };
  const prompt = buildPrompt({
    ...secret,
    services: [{ id: 'id-interno', name: 'Corte' }],
  });
  for (const text of ['id-interno', 'Mateo', '+57']) assert(!prompt.includes(text), text);
});
