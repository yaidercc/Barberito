import { assertEquals } from '@std/assert';
import { type ModelAnswer, type PhraseContext, toInterpretation } from './draft.ts';
import { ANSWER, CONTEXT, PHRASE } from './test-data.ts';

function draftOf(
  answer: Partial<ModelAnswer>,
  { transcript = PHRASE, ...context }: Partial<PhraseContext & { transcript: string }> = {},
) {
  const result = toInterpretation({ ...ANSWER, ...answer }, transcript, { ...CONTEXT, ...context });
  if (result.intent === 'UNKNOWN') throw new Error('Se esperaba un borrador');
  return { ...result.draft, confidence: result.confidence };
}

Deno.test('frase completa: pasa los datos y cambia el número por el id del servicio', () => {
  assertEquals(toInterpretation(ANSWER, PHRASE, CONTEXT), {
    intent: 'CREATE_APPOINTMENT',
    draft: {
      client_name: 'Juan',
      service_id: 'corte',
      date: '2026-11-19',
      time: '16:00',
      notes: null,
    },
    confidence: 'high',
  });
});

Deno.test('una frase que no es para agendar no trae borrador', () => {
  assertEquals(toInterpretation({ ...ANSWER, intent: 'UNKNOWN' }, PHRASE, CONTEXT), {
    intent: 'UNKNOWN',
  });
});

Deno.test('lo que no existe o no se puede agendar queda faltante y con confianza baja', () => {
  for (const date of ['2026-02-30', '18/11/2026', '2026-11-17', '2027-11-19', '']) {
    const draft = draftOf({ date });
    assertEquals([date, draft.date, draft.confidence], [date, null, 'low']);
  }
  for (const time of ['24:00', '04:60', '4:00', '4 pm']) {
    const draft = draftOf({ time });
    assertEquals([time, draft.time, draft.confidence], [time, null, 'low']);
  }
  for (const service of [0, 4, -1]) {
    const draft = draftOf({ service });
    assertEquals([service, draft.service_id, draft.confidence], [service, null, 'low']);
  }
});

Deno.test('acepta desde hoy hasta dentro de un año', () => {
  assertEquals(draftOf({ date: '2026-11-18' }).date, '2026-11-18');
  assertEquals(draftOf({ date: '2027-11-18' }).date, '2027-11-18');
});

Deno.test('que falte un dato no baja la confianza', () => {
  const draft = draftOf({ service: null, client_name: null, date: null, time: null });
  assertEquals(draft, {
    client_name: null,
    service_id: null,
    date: null,
    time: null,
    notes: null,
    confidence: 'high',
  });
});

Deno.test('hora sin día: es hoy solo si no ha pasado', () => {
  assertEquals(draftOf({ date: null, time: '04:00' }).date, '2026-11-18');
  assertEquals(draftOf({ date: null, time: '02:00' }).date, null);
  assertEquals(draftOf({ date: null, time: '11:00' }).date, null);
  // Dijo un día que no sirve: no se cambia por hoy.
  assertEquals(draftOf({ date: '2026-11-17', time: '04:00' }).date, null);
});

Deno.test('para hoy, las 8 o las 9 que ya pasaron son de la noche', () => {
  const when = (answer: Partial<ModelAnswer>, transcript = 'Carlos a las 8', now = CONTEXT.now) => {
    const { date, time } = draftOf(answer, { transcript, now });
    return [date, time];
  };
  assertEquals(when({ date: null, time: '08:00' }), ['2026-11-18', '20:00']);
  assertEquals(when({ date: null, time: '09:30' }), ['2026-11-18', '21:30']);
  assertEquals(when({ date: '2026-11-18', time: '08:00' }), ['2026-11-18', '20:00']);
  // A las 7 a. m. todavía no han llegado las 8 de la mañana.
  const early = new Date('2026-11-18T12:00:00Z');
  assertEquals(when({ date: null, time: '08:00' }, undefined, early), ['2026-11-18', '08:00']);
  // Otro día, dicho "de la mañana", las 11, o pasadas también las 8 de la noche: no cambia.
  assertEquals(when({ time: '08:00' }), ['2026-11-19', '08:00']);
  assertEquals(when({ date: null, time: '08:00' }, 'a las 8 de la mañana'), [null, '08:00']);
  assertEquals(when({ date: null, time: '11:00' }), [null, '11:00']);
  const late = new Date('2026-11-19T02:00:00Z');
  assertEquals(when({ date: null, time: '08:00' }, undefined, late), [null, '08:00']);
});

Deno.test('hoy es el día del barbero, aunque en UTC ya sea mañana', () => {
  const now = new Date('2026-11-19T01:00:00Z'); // 8:00 p. m. del 18 en Bogotá
  assertEquals(
    draftOf({ date: null, time: '08:30' }, { now, transcript: 'a las 8 y media de la noche' }).date,
    '2026-11-18',
  );
  assertEquals(draftOf({ date: '2026-11-18' }, { now }).date, '2026-11-18');
});

Deno.test('hora sin mañana ni tarde: de 8 a 11 es a. m. y de 12 a 7, desde el mediodía', () => {
  for (
    const [said, expected] of [
      ['08:00', '08:00'],
      ['11:45', '11:45'],
      ['12:00', '12:00'],
      ['01:15', '13:15'],
      ['05:00', '17:00'],
      ['07:30', '19:30'],
      ['15:00', '15:00'],
    ]
  ) {
    assertEquals([said, draftOf({ time: said }).time], [said, expected]);
  }
});

Deno.test('si dijo la parte del día, esa manda', () => {
  for (
    const [transcript, said, expected] of [
      ['mañana a las 4', '04:00', '16:00'],
      ['mañana a las 7 de la mañana', '07:00', '07:00'],
      ['mañana por la mañana a las 7', '07:00', '07:00'],
      ['a las 7 a. m.', '07:00', '07:00'],
      ['a las 8 de la noche', '08:00', '20:00'],
      ['a las 9:30 p.m.', '09:30', '21:30'],
      ['a las 12:30 pm', '12:30', '12:30'],
      ['a las 4 de la tarde', '16:00', '16:00'],
      ['a las 12 de la noche', '12:00', null],
      ['en media hora', '07:00', '07:00'],
      ['dentro de 20 minutos', '07:00', '07:00'],
    ] as const
  ) {
    assertEquals([transcript, draftOf({ time: said }, { transcript }).time], [
      transcript,
      expected,
    ]);
  }
});

Deno.test('el mismo día de la semana: hoy si la hora no ha pasado, o en ocho días', () => {
  const wednesday = { date: '2026-11-18', is_weekday: true };
  assertEquals(draftOf({ ...wednesday, time: '05:00' }).date, '2026-11-18');
  assertEquals(draftOf({ ...wednesday, time: '10:00' }).date, '2026-11-25');
  assertEquals(draftOf({ ...wednesday, time: null }).date, '2026-11-18');
  // Dijo "hoy": no se cambia de día. La tarjeta avisa que esa hora ya pasó.
  assertEquals(draftOf({ date: '2026-11-18', time: '10:00' }).date, '2026-11-18');
});

Deno.test('con un solo servicio activo, ese queda escogido', () => {
  const services = [{ id: 'corte', name: 'Corte' }];
  assertEquals(draftOf({ service: null }, { services }).service_id, 'corte');
  assertEquals(draftOf({ service: null }, { services: [] }).service_id, null);
});

Deno.test('limpia y recorta los textos', () => {
  const draft = draftOf({ client_name: '  Ana  ', notes: 'x'.repeat(400) });
  assertEquals(draft.client_name, 'Ana');
  assertEquals(draft.notes?.length, 300);
  assertEquals(draftOf({ client_name: '  ', notes: '' }).client_name, null);
});
