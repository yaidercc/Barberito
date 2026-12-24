/**
 * Mide qué tan bien entiende la IA frases reales. No corre con los tests: necesita la clave, gasta
 * cupo de Groq y tarda unos 4 minutos por el límite de solicitudes por minuto.
 *
 *   npm run fn:eval
 */
import { type Draft, toInterpretation } from './draft.ts';
import { interpret } from './interpret.ts';
import { CONTEXT } from './test-data.ts';

/** cliente, servicio, fecha y hora. null: debe quedar faltante. */
type Expected = [
  client: string | null,
  service: string | null,
  date: string | null,
  time: string | null,
];

const WED = '2026-11-18'; // hoy, 2:00 p. m.
const THU = '2026-11-19';
const FRI = '2026-11-20';
const SAT = '2026-11-21';

const PHRASES: [phrase: string, expected: Expected | 'UNKNOWN'][] = [
  ['agéndame a Juan mañana a las 4 para corte', ['Juan', 'corte', THU, '16:00']],
  ['el viernes a las cuatro y media barba Andrés', ['Andrés', 'barba', FRI, '16:30']],
  ['Pedro el miércoles a las 5 para corte', ['Pedro', 'corte', WED, '17:00']],
  ['Pedro el miércoles a las 10 para corte', ['Pedro', 'corte', '2026-11-25', '10:00']],
  ['ponme a Carlos pa mañana a las 8 una motilada', ['Carlos', 'corte', THU, '08:00']],
  ['Mateo mañana a las 12 barba', ['Mateo', 'barba', THU, '12:00']],
  ['Julián el sábado a las 7 corte y barba', ['Julián', 'combo', SAT, '19:00']],
  ['Sebastián mañana a las 3 y cuarto corte', ['Sebastián', 'corte', THU, '15:15']],
  ['Felipe el viernes a las 3 y media motilada y barba', ['Felipe', 'combo', FRI, '15:30']],
  ['Ana mañana al mediodía para corte', ['Ana', 'corte', THU, '12:00']],
  ['Carlos a las 4', ['Carlos', null, WED, '16:00']],
  ['Carlos a las 8', ['Carlos', null, WED, '20:00']],
  ['Carlos a las 11', ['Carlos', null, null, '11:00']],
  ['anota a don Jaime Restrepo pasado mañana a las 9 de la mañana barba', [
    'Jaime Restrepo',
    'barba',
    FRI,
    '09:00',
  ]],
  ['ayer a las 4 Juan corte', ['Juan', 'corte', null, '16:00']],
  ['qué calor hace hoy', 'UNKNOWN'],
  ['cancela la cita de Juan', 'UNKNOWN'],
  ['qué tengo mañana', 'UNKNOWN'],
  ['mañana a las 5 para barba', [null, 'barba', THU, '17:00']],
  ['agenda a Luisa el lunes en la tarde para corte', ['Luisa', 'corte', '2026-11-23', null]],
  ['Camilo mañana a las 8 de la noche corte', ['Camilo', 'corte', THU, '20:00']],
  ['Andrés un cuarto para las 5 hoy barba', ['Andrés', 'barba', WED, '16:45']],
  ['Diego en ocho días a las 2 corte', ['Diego', 'corte', '2026-11-25', '14:00']],
  ['Óscar en una hora para corte', ['Óscar', 'corte', WED, '15:00']],
  ['agéndame a Miguel el jueves a las 6 corte quiere degradado bajo', [
    'Miguel',
    'corte',
    THU,
    '18:00',
  ]],
  ['apúntame a Kevin Ospina el martes a las 6 y media para barba', [
    'Kevin Ospina',
    'barba',
    '2026-11-24',
    '18:30',
  ]],
  ['el miércoles a las 9 y cuarto corte y barba para Wilson', [
    'Wilson',
    'combo',
    '2026-11-25',
    '09:15',
  ]],
  ['hoy a las 7 le toca motilarse a Brayan', ['Brayan', 'corte', WED, '19:00']],
  ['mañana por la mañana a las 7 Gloria corte', ['Gloria', 'corte', THU, '07:00']],
  ['resérvale a Tomás el domingo a la 1 barba', ['Tomás', 'barba', '2026-11-22', '13:00']],
  ['un turno para Santiago el 5 de diciembre a las 10 y media', [
    'Santiago',
    null,
    '2026-12-05',
    '10:30',
  ]],
];

/** 10 solicitudes por minuto. */
const INTERVAL_MS = 6_500;

const limits: Record<string, string> = {};
const times: number[] = [];
let correct = 0;
let dangerous = 0;

for (const [index, [phrase, expected]] of PHRASES.entries()) {
  if (index > 0) await new Promise((resolve) => setTimeout(resolve, INTERVAL_MS));
  const startedAt = Date.now();
  let actual: string;
  let confident = false;
  try {
    const answer = await interpret(phrase, CONTEXT, {
      apiKey: Deno.env.get('GROQ_API_KEY'),
      model: Deno.env.get('VOICE_MODEL'),
      fetch: async (...args) => {
        const response = await fetch(...args);
        for (const [name, value] of response.headers) {
          if (name.startsWith('x-ratelimit')) limits[name] = value;
        }
        return response;
      },
    });
    times.push(Date.now() - startedAt);
    const result = toInterpretation(answer, phrase, CONTEXT);
    if (result.intent === 'UNKNOWN') actual = 'UNKNOWN';
    else {
      actual = describe(result.draft);
      confident = result.confidence === 'high';
      if (result.draft.notes) console.log(`      notas: ${result.draft.notes}`);
    }
  } catch (error) {
    actual = `ERROR ${error instanceof Error ? error.message : error}`;
  }

  const wanted = expected === 'UNKNOWN' ? expected : expected.join(' | ');
  const ok = actual === wanted;
  if (ok) correct++;
  // Lo peor: una fecha u hora equivocada sin avisar.
  const wrongWhen = !ok && confident && actual.split(' | ').slice(2).join() !==
      wanted.split(' | ').slice(2).join();
  if (wrongWhen) dangerous++;
  console.log(`${ok ? 'OK   ' : wrongWhen ? 'GRAVE' : 'FALLA'} "${phrase}" → ${actual}`);
  if (!ok) console.log(`      se esperaba: ${wanted}`);
}

times.sort((a, b) => a - b);
console.log(
  `\n${correct} de ${PHRASES.length} bien. Fecha u hora mal con confianza alta: ${dangerous}`,
);
console.log(`Tiempo: mediana ${times[times.length >> 1]} ms, máximo ${times.at(-1)} ms`);
console.log('Límites de Groq:', limits);

function describe({ client_name, service_id, date, time }: Draft): string {
  return [client_name, service_id, date, time].join(' | ');
}
