import { fireEvent, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchBarber, updateBarber, type Barber } from '@/features/barber/api/barber.api';
import { BarberGate } from '@/features/barber/components/BarberGate';
import { AppError } from '@/shared/lib/errors';
import { barber } from '@/test/agenda';
import { renderWithProviders } from '@/test/render';
import { SlotIntervalSection } from './SlotIntervalSection';

vi.mock('@/features/barber/api/barber.api');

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
