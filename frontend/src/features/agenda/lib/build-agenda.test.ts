import { describe, expect, it } from 'vitest';
import { toTimeInput } from '@/shared/lib/dates';
import { at, makeAppointment, makeTimeOff, MONDAY, TIMEZONE, workingHours } from '@/test/agenda';
import {
  buildAgenda,
  findCurrentAppointment,
  findNextAppointment,
  type AgendaData,
} from './build-agenda';

const BEFORE = at('08:00');

function build(data: Partial<AgendaData> = {}, now = BEFORE, from = MONDAY, to = from) {
  return buildAgenda({
    from,
    to,
    timezone: TIMEZONE,
    now,
    workingHours,
    appointments: [],
    timeOff: [],
    ...data,
  });
}

/** Los elementos del primer día como texto: "free 10:00-12:30". */
function items(...args: Parameters<typeof build>): string[] {
  return build(...args)[0]!.items.map((item) => {
    const range = `${toTimeInput(item.start, TIMEZONE)}-${toTimeInput(item.end, TIMEZONE)}`;
    return `${item.type === 'free' && item.isPast ? 'past' : item.type} ${range}`;
  });
}

describe('buildAgenda', () => {
  it('día sin citas: dos huecos y el almuerzo no aparece', () => {
    expect(items()).toEqual(['free 10:00-12:30', 'free 13:30-19:00']);
    expect(build()[0]!.summary.freeMinutes).toBe(150 + 330);
  });

  it('cita al empezar el día', () => {
    expect(items({ appointments: [makeAppointment('10:00', '10:30')] })).toEqual([
      'appointment 10:00-10:30',
      'free 10:30-12:30',
      'free 13:30-19:00',
    ]);
  });

  it('citas seguidas, sin un hueco entre ellas', () => {
    const appointments = [makeAppointment('10:00', '10:30'), makeAppointment('10:30', '11:00')];
    expect(items({ appointments }).slice(0, 3)).toEqual([
      'appointment 10:00-10:30',
      'appointment 10:30-11:00',
      'free 11:00-12:30',
    ]);
  });

  it('un hueco de 3 minutos no aparece', () => {
    const appointments = [makeAppointment('10:00', '10:30'), makeAppointment('10:33', '11:03')];
    expect(items({ appointments }).slice(0, 3)).toEqual([
      'appointment 10:00-10:30',
      'appointment 10:33-11:03',
      'free 11:03-12:30',
    ]);
  });

  it('un bloqueo que pasa del cierre se recorta', () => {
    expect(items({ timeOff: [makeTimeOff('18:00', '21:00')] })).toEqual([
      'free 10:00-12:30',
      'free 13:30-18:00',
      'timeOff 18:00-19:00',
    ]);
  });

  it('una cita dentro de un bloqueo lo parte en dos', () => {
    const data = {
      appointments: [makeAppointment('15:30', '16:00')],
      timeOff: [makeTimeOff('15:00', '17:00')],
    };
    expect(items(data).slice(1)).toEqual([
      'free 13:30-15:00',
      'timeOff 15:00-15:30',
      'appointment 15:30-16:00',
      'timeOff 16:00-17:00',
      'free 17:00-19:00',
    ]);
  });

  it('dos bloqueos que se cruzan no se muestran encimados', () => {
    const timeOff = [makeTimeOff('15:00', '17:00'), makeTimeOff('16:00', '18:00')];
    expect(items({ timeOff }).slice(1)).toEqual([
      'free 13:30-15:00',
      'timeOff 15:00-17:00',
      'timeOff 17:00-18:00',
      'free 18:00-19:00',
    ]);
  });

  it('un bloqueo de varios días cubre cada día completo', () => {
    const timeOff = [
      { ...makeTimeOff('00:00', '01:00'), ends_at: at('00:00', '2026-11-18').toISOString() },
    ];
    const days = build({ timeOff }, BEFORE, MONDAY, '2026-11-18');
    expect(days.map((day) => day.summary.freeMinutes)).toEqual([0, 0, 480]);
  });

  it('una cita fuera de horario sale después del último hueco', () => {
    expect(items({ appointments: [makeAppointment('19:30', '20:00')] }).at(-1)).toBe(
      'appointment 19:30-20:00',
    );
  });

  it('día cerrado con una cita: sale la cita y no hay huecos', () => {
    const sunday = '2026-11-22';
    const appointments = [makeAppointment('11:00', '11:30', { day: sunday })];
    expect(items({ appointments }, BEFORE, sunday)).toEqual(['appointment 11:00-11:30']);
    expect(build({ appointments }, BEFORE, sunday)[0]!.workingBlocks).toEqual([]);
  });

  it('una cita de noche pertenece al día del barbero, no al de UTC', () => {
    const appointments = [makeAppointment('19:30', '20:00')];
    expect(appointments[0]!.starts_at).toBe('2026-11-17T00:30:00.000Z');
    const [monday, tuesday] = build({ appointments }, BEFORE, MONDAY, '2026-11-17');
    expect(monday!.summary.appointments).toBe(1);
    expect(tuesday!.summary.appointments).toBe(0);
  });

  it('dos bloques de horario seguidos son un solo hueco', () => {
    const hours = [
      { weekday: 1, start_time: '10:00:00', end_time: '12:00:00' },
      { weekday: 1, start_time: '12:00:00', end_time: '14:00:00' },
    ];
    expect(items({ workingHours: hours })).toEqual(['free 10:00-14:00']);
  });

  it('el hueco en curso se parte en la hora actual', () => {
    expect(items({}, at('15:20'))).toEqual([
      'past 10:00-12:30',
      'past 13:30-15:20',
      'free 15:20-19:00',
    ]);
  });

  it('un hueco que apenas empieza o que ya termina no deja pedazos inútiles', () => {
    expect(items({}, at('13:30')).at(-1)).toBe('free 13:30-19:00');
    expect(items({}, at('13:32')).slice(1)).toEqual(['free 13:32-19:00']);
    expect(items({}, at('18:57')).slice(1)).toEqual(['past 13:30-18:57']);
  });

  it('el resumen cuadra con los elementos', () => {
    const appointments = [
      makeAppointment('10:00', '10:30', { status: 'DONE' }),
      makeAppointment('14:00', '14:45', { price: 35000 }),
    ];
    // A las 15:20: el tiempo libre del día no cambia porque ya haya pasado.
    expect(build({ appointments }, at('15:20'))[0]!.summary).toEqual({
      appointments: 2,
      bookedMinutes: 75,
      freeMinutes: 480 - 75,
      earned: 25000,
    });
  });

  it('un rango de 7 días sale en orden', () => {
    const days = build({}, BEFORE, MONDAY, '2026-11-22');
    expect(days.map((day) => day.date)).toEqual([
      '2026-11-16',
      '2026-11-17',
      '2026-11-18',
      '2026-11-19',
      '2026-11-20',
      '2026-11-21',
      '2026-11-22',
    ]);
    expect(days.map((day) => day.items.length)).toEqual([2, 2, 2, 2, 2, 2, 0]);
  });
});

describe('cita en curso y siguiente', () => {
  const day = build({
    appointments: [
      makeAppointment('10:00', '10:30', { status: 'DONE' }),
      makeAppointment('11:00', '11:30'),
      makeAppointment('16:00', '16:30'),
    ],
  })[0]!;
  const time = (item?: { start: Date }) => item && toTimeInput(item.start, TIMEZONE);

  it.each([
    ['10:10', '11:00', '11:00'],
    ['11:10', '11:00', '16:00'],
    ['11:30', '16:00', '16:00'],
    ['17:00', undefined, undefined],
  ])('a las %s: resaltada %s, siguiente %s', (now, current, next) => {
    expect(time(findCurrentAppointment(day.items, at(now)))).toBe(current);
    expect(time(findNextAppointment(day.items, at(now)))).toBe(next);
  });
});
