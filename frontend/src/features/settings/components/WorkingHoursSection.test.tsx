import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkingHours } from '@/features/agenda/lib/agenda-types';
import { AppError } from '@/shared/lib/errors';
import { workingHours } from '@/test/agenda';
import { renderWithProviders } from '@/test/render';
import { fetchWorkingHours, replaceWorkingHours } from '../api/working-hours.api';
import { WorkingHoursSection } from './WorkingHoursSection';

vi.mock('../api/working-hours.api');

let stored: WorkingHours[];

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const toggleOpen = () => fireEvent.click(screen.getByRole('switch', { name: 'Trabajo este día' }));

const rows = () =>
  within(screen.getByRole('list', { name: 'Horario por día' }))
    .getAllByRole('button')
    .map((row) => row.textContent);

/** Lo que se guardó, como "2 09:00-18:00". */
const saved = () =>
  vi
    .mocked(replaceWorkingHours)
    .mock.lastCall?.[0].map(
      ({ weekday, start_time, end_time }) =>
        `${weekday} ${start_time.slice(0, 5)}-${end_time.slice(0, 5)}`,
    )
    .sort();

async function openDay(name: string) {
  renderWithProviders(<WorkingHoursSection />);
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(`^${name}`) }));
}

async function saveDay() {
  click('Guardar');
  await screen.findByText('Horario guardado');
}

beforeEach(() => {
  vi.resetAllMocks();
  stored = workingHours;
  vi.mocked(fetchWorkingHours).mockImplementation(async () => stored);
  vi.mocked(replaceWorkingHours).mockImplementation(async (week) => (stored = week));
});

describe('ver el horario', () => {
  it('muestra los siete días con su almuerzo, y cuáles están cerrados', async () => {
    renderWithProviders(<WorkingHoursSection />);
    await screen.findByRole('list', { name: 'Horario por día' });
    expect(rows()).toHaveLength(7);
    expect(rows()[0]).toBe('Lunes 10:00 a. m. – 7:00 p. m. Almuerzo 12:30 – 1:30 p. m.');
    expect(rows()[6]).toBe('Domingo Cerrado');
  });
});

describe('editar un día', () => {
  it('cambia las horas y el almuerzo sin tocar los demás días', async () => {
    stored = [
      { weekday: 1, start_time: '10:00:00', end_time: '19:00:00' },
      { weekday: 2, start_time: '09:00:00', end_time: '18:00:00' },
    ];
    await openDay('Martes');
    click('Agregar almuerzo');
    await saveDay();
    expect(saved()).toEqual(['1 10:00-19:00', '2 09:00-12:00', '2 13:00-18:00']);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(rows()[1]).toBe('Martes 9:00 a. m. – 6:00 p. m. Almuerzo 12:00 – 1:00 p. m.');
  });

  it('quita el almuerzo', async () => {
    await openDay('Lunes');
    click('Quitar almuerzo');
    await saveDay();
    expect(saved()).toContain('1 10:00-19:00');
    expect(saved()).toHaveLength(11);
  });

  it('cierra un día', async () => {
    await openDay('Sábado');
    toggleOpen();
    expect(screen.queryByLabelText('Abre')).not.toBeInTheDocument();
    await saveDay();
    expect(rows()[5]).toBe('Sábado Cerrado');
    expect(saved()).toHaveLength(10);
  });

  it('cierra a medianoche', async () => {
    await openDay('Domingo');
    toggleOpen();
    type('Abre', '14:00');
    type('Cierra', '00:00');
    await saveDay();
    expect(saved()).toContain('7 14:00-24:00');
  });

  it('parte del horario que hay en la base, no del que estaba en pantalla', async () => {
    stored = [];
    await openDay('Lunes');
    stored = [{ weekday: 5, start_time: '08:00:00', end_time: '12:00:00' }];
    toggleOpen();
    await saveDay();
    expect(saved()).toEqual(['1 09:00-18:00', '5 08:00-12:00']);
  });
});

describe('errores', () => {
  it.each(['', '09:00', '19:03'])('no guarda si cierra a las "%s"', async (time) => {
    await openDay('Lunes');
    type('Cierra', time);
    click('Guardar');
    expect(screen.getByLabelText('Cierra')).toBeInvalid();
    expect(replaceWorkingHours).not.toHaveBeenCalled();
  });

  it('no guarda un almuerzo fuera del horario', async () => {
    await openDay('Lunes');
    type('Desde', '09:00');
    click('Guardar');
    expect(screen.getByLabelText('Desde')).toHaveAccessibleDescription(
      'Debe quedar entre la hora de abrir y la de cerrar',
    );
    expect(replaceWorkingHours).not.toHaveBeenCalled();
  });

  it('si falla al guardar dice por qué y conserva lo escrito', async () => {
    vi.mocked(replaceWorkingHours).mockRejectedValue(new AppError('NETWORK', 'Sin conexión'));
    await openDay('Lunes');
    type('Abre', '08:00');
    click('Guardar');
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión');
    expect(screen.getByLabelText('Abre')).toHaveValue('08:00');
    expect(rows()[0]).toContain('10:00 a. m.');
  });
});

it('configura la semana desde cero en un solo formulario', async () => {
  stored = [];
  await openDay('Lunes');
  toggleOpen();
  type('Abre', '10:00');
  type('Cierra', '19:00');
  click('Agregar almuerzo');
  ['Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'].forEach((day) =>
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: day })),
  );
  await saveDay();
  expect(saved()).toEqual(
    [1, 2, 3, 4, 5, 6].flatMap((day) => [`${day} 10:00-12:00`, `${day} 13:00-19:00`]),
  );
  expect(rows()[6]).toBe('Domingo Cerrado');
});
