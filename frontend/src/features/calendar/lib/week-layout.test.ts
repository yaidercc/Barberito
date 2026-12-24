import { describe, expect, it } from 'vitest';
import { buildAgenda, type AgendaData } from '@/features/agenda/lib/build-agenda';
import { at, makeAppointment, MONDAY, TIMEZONE, workingHours } from '@/test/agenda';
import { HOUR_HEIGHT, layoutWeek, timeAtOffset } from './week-layout';

function layout(data: Partial<AgendaData> = {}, now = at('08:00')) {
  const days = buildAgenda({
    from: MONDAY,
    to: '2026-11-22',
    timezone: TIMEZONE,
    now,
    workingHours,
    appointments: [],
    timeOff: [],
    ...data,
  });
  return layoutWeek(days, TIMEZONE, now);
}

describe('layoutWeek', () => {
  it('va de lunes a sábado, con las horas del horario laboral', () => {
    const { columns, hours, height } = layout();
    expect(columns.map((column) => column.date)).toEqual([
      '2026-11-16',
      '2026-11-17',
      '2026-11-18',
      '2026-11-19',
      '2026-11-20',
      '2026-11-21',
    ]);
    expect(hours).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18]);
    expect(height).toBe(9 * HOUR_HEIGHT);
  });

  it('muestra el domingo si tiene citas', () => {
    const appointments = [makeAppointment('11:00', '11:30', { day: '2026-11-22' })];
    expect(layout({ appointments }).columns).toHaveLength(7);
  });

  it('cada bloque ocupa lo que dura', () => {
    const { columns } = layout({ appointments: [makeAppointment('11:00', '11:20')] });
    const block = columns[0]!.blocks.find(({ item }) => item.type === 'appointment');
    expect(block).toMatchObject({ top: HOUR_HEIGHT, height: 24 });
    // El almuerzo queda fuera de las franjas de trabajo.
    expect(columns[0]!.working).toEqual([
      { top: 0, height: 2.5 * HOUR_HEIGHT },
      { top: 3.5 * HOUR_HEIGHT, height: 5.5 * HOUR_HEIGHT },
    ]);
  });

  it('se extiende para mostrar completa una cita fuera de horario', () => {
    const appointments = [
      makeAppointment('08:30', '09:00'),
      makeAppointment('19:45', '20:15', { day: '2026-11-18' }),
    ];
    const { hours } = layout({ appointments });
    expect([hours[0], hours.at(-1)]).toEqual([8, 20]);
  });

  it('una cita que pasa de medianoche se corta al final del día', () => {
    const late = makeAppointment('23:30', '24:00');
    const appointments = [{ ...late, ends_at: at('00:30', '2026-11-17').toISOString() }];
    const { columns, height } = layout({ appointments });
    const block = columns[0]!.blocks.at(-1)!;
    expect(block.top + block.height).toBe(height);
  });

  it('marca la hora actual solo en la columna de hoy', () => {
    const { columns } = layout({}, at('11:30', '2026-11-18'));
    expect(columns.map((column) => column.nowTop)).toEqual([
      null,
      null,
      1.5 * HOUR_HEIGHT,
      null,
      null,
      null,
    ]);
    expect(layout({}, at('07:00')).columns[0]!.nowTop).toBeNull();
  });

  it('sin horario ni citas muestra un rango normal', () => {
    const { hours } = layout({ workingHours: [] });
    expect([hours[0], hours.at(-1)]).toEqual([9, 17]);
  });
});

describe('timeAtOffset', () => {
  const free = { start: at('13:30'), end: at('19:00') };

  it('redondea hacia abajo al intervalo de agenda', () => {
    const offset = ((60 + 50) / 60) * HOUR_HEIGHT; // 3:20 p. m.
    expect(timeAtOffset(free, offset, 15)).toEqual(at('15:15'));
    expect(timeAtOffset(free, offset, 30)).toEqual(at('15:00'));
  });

  it('nunca queda antes del hueco', () => {
    expect(timeAtOffset({ start: at('14:50'), end: at('19:00') }, 1, 30)).toEqual(at('14:50'));
  });
});
