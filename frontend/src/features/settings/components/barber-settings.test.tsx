import { fireEvent, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchBarber, updateBarber, type Barber } from '@/features/barber/api/barber.api';
import { BarberGate } from '@/features/barber/components/BarberGate';
import { AppError } from '@/shared/lib/errors';
import { barber } from '@/test/agenda';
import { renderWithProviders } from '@/test/render';
import { ConfirmationSection } from './ConfirmationSection';
import { ProfileSection } from './ProfileSection';
import { SlotIntervalSection } from './SlotIntervalSection';

vi.mock('@/features/barber/api/barber.api');

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

/** Con BarberGate, para comprobar que lo guardado se ve sin recargar. */
async function open(Section: (props: { barber: Barber }) => ReactNode) {
  renderWithProviders(<BarberGate>{(current) => <Section barber={current} />}</BarberGate>);
  await screen.findByRole('region');
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(fetchBarber).mockResolvedValue(barber);
  vi.mocked(updateBarber).mockImplementation(async (_id, changes) => ({ ...barber, ...changes }));
});

describe('intervalo de agenda', () => {
  const pressed = () => screen.getByRole('button', { pressed: true }).textContent;

  it('se guarda al tocar la opción', async () => {
    await open(SlotIntervalSection);
    expect(pressed()).toBe('15 min');
    click('30 min');
    expect(await screen.findByText('Horas para agendar cada 30 minutos')).toBeInTheDocument();
    expect(updateBarber).toHaveBeenCalledWith('barber-1', { slot_interval_min: 30 });
    expect(pressed()).toBe('30 min');
  });

  it('si falla dice por qué y deja marcado el anterior', async () => {
    vi.mocked(updateBarber).mockRejectedValue(new AppError('NETWORK', 'Sin conexión'));
    await open(SlotIntervalSection);
    click('60 min');
    expect(await screen.findByText('Sin conexión')).toBeInTheDocument();
    expect(pressed()).toBe('15 min');
  });
});

describe('confirmación para clientes', () => {
  it('cambia la dirección y la nota', async () => {
    await open(ConfirmationSection);
    click(/Calle 10/);
    type('Dirección (opcional)', ' Carrera 5 # 1-2 ');
    type('Nota (opcional)', 'Trae la gorra.');
    click('Guardar');
    expect(await screen.findByText('Confirmación guardada')).toBeInTheDocument();
    expect(updateBarber).toHaveBeenCalledWith('barber-1', {
      address: 'Carrera 5 # 1-2',
      confirmation_note: 'Trae la gorra.',
    });
    expect(screen.getByText('Carrera 5 # 1-2')).toBeInTheDocument();
    expect(screen.getByText('Trae la gorra.')).toBeInTheDocument();
  });

  it('se pueden dejar vacías', async () => {
    await open(ConfirmationSection);
    click(/Calle 10/);
    type('Dirección (opcional)', '');
    type('Nota (opcional)', ' ');
    click('Guardar');
    expect(await screen.findByText('Sin dirección')).toBeInTheDocument();
    expect(screen.getByText('Sin nota')).toBeInTheDocument();
    expect(updateBarber).toHaveBeenCalledWith('barber-1', {
      address: null,
      confirmation_note: '',
    });
  });

  it('no acepta más de 200 letras', async () => {
    await open(ConfirmationSection);
    click(/Calle 10/);
    type('Nota (opcional)', 'a'.repeat(201));
    click('Guardar');
    await vi.waitFor(() =>
      expect(screen.getByLabelText('Nota (opcional)')).toHaveAccessibleDescription(
        'Escribe máximo 200 letras',
      ),
    );
    expect(updateBarber).not.toHaveBeenCalled();
  });
});

describe('perfil', () => {
  it('cambia el nombre de la barbería', async () => {
    await open(ProfileSection);
    click(/Juan Pérez/);
    type('Nombre de la barbería', ' Barbería El Rey ');
    click('Guardar');
    expect(await screen.findByText('Barbería El Rey')).toBeInTheDocument();
    expect(updateBarber).toHaveBeenCalledWith('barber-1', {
      name: 'Juan Pérez',
      shop_name: 'Barbería El Rey',
    });
  });

  it.each(['J', '   '])('no acepta el nombre "%s"', async (value) => {
    await open(ProfileSection);
    click(/Juan Pérez/);
    type('Tu nombre', value);
    click('Guardar');
    await vi.waitFor(() =>
      expect(screen.getByLabelText('Tu nombre')).toHaveAccessibleDescription(
        'Escribe al menos 2 letras',
      ),
    );
    expect(updateBarber).not.toHaveBeenCalled();
  });

  it('si falla dice por qué y conserva lo escrito', async () => {
    vi.mocked(updateBarber).mockRejectedValue(new AppError('NETWORK', 'Sin conexión'));
    await open(ProfileSection);
    click(/Juan Pérez/);
    type('Tu nombre', 'Pedro');
    click('Guardar');
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión');
    expect(screen.getByLabelText('Tu nombre')).toHaveValue('Pedro');
  });
});
