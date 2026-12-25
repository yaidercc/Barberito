import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@/shared/lib/errors';
import { renderWithProviders } from '@/test/render';
import {
  createService,
  fetchAllServices,
  updateService,
  type ManagedService,
} from '../api/services.api';
import { ServicesSection } from './ServicesSection';

vi.mock('../api/services.api');

const CORTE: ManagedService = {
  id: 'corte',
  name: 'Corte',
  duration_min: 30,
  price: 25000,
  color: 'red',
  is_active: true,
};
const BARBA: ManagedService = {
  id: 'barba',
  name: 'Barba',
  duration_min: 20,
  price: 15000,
  color: 'blue',
  is_active: true,
};

/** La base de datos simulada: cada cambio se ve al volver a pedir la lista. */
let stored: ManagedService[];

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const names = (list: string) =>
  within(screen.getByRole('list', { name: list }))
    .getAllByRole('button')
    .map((row) => row.textContent);

async function openSection() {
  renderWithProviders(<ServicesSection barberId="barber-1" />);
  await screen.findByRole('button', { name: 'Agregar' });
}

beforeEach(() => {
  vi.resetAllMocks();
  stored = [BARBA, CORTE];
  vi.mocked(fetchAllServices).mockImplementation(async () => stored);
  vi.mocked(createService).mockImplementation(async (_barberId, values) => {
    stored = [...stored, { id: 'nuevo', is_active: true, ...values }];
  });
  vi.mocked(updateService).mockImplementation(async (id, changes) => {
    stored = stored.map((service) => (service.id === id ? { ...service, ...changes } : service));
  });
});

describe('administrar servicios', () => {
  it('muestra nombre, duración y precio', async () => {
    await openSection();
    expect(names('Servicios activos')).toEqual(['Barba 20 min $15.000', 'Corte 30 min $25.000']);
  });

  it('sin servicios lo dice y deja agregar el primero', async () => {
    stored = [];
    await openSection();
    expect(screen.getByText(/Todavía no tienes servicios/)).toBeInTheDocument();
    click('Agregar');
    expect(screen.getByRole('dialog', { name: 'Nuevo servicio' })).toBeInTheDocument();
  });

  it('agrega un servicio, con 30 minutos y rojo si no se cambia', async () => {
    await openSection();
    click('Agregar');
    expect(screen.getByLabelText('Duración (minutos)')).toHaveValue('30');
    expect(screen.getByRole('button', { name: 'Rojo' })).toHaveAttribute('aria-pressed', 'true');
    type('Nombre', 'Cejas');
    type('Duración (minutos)', '10');
    type('Precio ($)', '8.000');
    click('Verde');
    click('Guardar');
    expect(await screen.findByRole('button', { name: /Cejas 10 min \$8\.000/ })).toBeVisible();
    expect(createService).toHaveBeenCalledWith('barber-1', {
      name: 'Cejas',
      duration_min: 10,
      price: 8000,
      color: 'green',
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Servicio agregado')).toBeInTheDocument();
  });

  it('edita el precio y puede conservar su propio nombre', async () => {
    await openSection();
    click(/^Corte/);
    expect(screen.getByLabelText('Precio ($)')).toHaveValue('25.000');
    type('Precio ($)', '30000');
    click('Guardar');
    expect(await screen.findByRole('button', { name: /Corte 30 min \$30\.000/ })).toBeVisible();
    expect(updateService).toHaveBeenCalledWith('corte', expect.objectContaining({ price: 30000 }));
  });

  it('dice junto a cada campo qué corregir y no guarda', async () => {
    await openSection();
    click('Agregar');
    type('Duración (minutos)', '32');
    click('Guardar');
    await vi.waitFor(() => expect(screen.getByLabelText('Nombre')).toBeInvalid());
    expect(screen.getByLabelText('Nombre')).toHaveAccessibleDescription('Escribe el nombre');
    expect(screen.getByLabelText('Precio ($)')).toHaveAccessibleDescription('Escribe el precio');
    expect(screen.getByLabelText('Duración (minutos)')).toHaveAccessibleDescription(
      'Escribe la duración de 5 en 5 minutos',
    );
    expect(createService).not.toHaveBeenCalled();
  });

  it('no repite el nombre de otro, aunque esté desactivado', async () => {
    stored = [{ ...CORTE, is_active: false }];
    await openSection();
    click('Agregar');
    type('Nombre', 'corte');
    type('Precio ($)', '1000');
    click('Guardar');
    await vi.waitFor(() =>
      expect(screen.getByLabelText('Nombre')).toHaveAccessibleDescription(
        'Ya tienes un servicio con ese nombre',
      ),
    );
    expect(createService).not.toHaveBeenCalled();
  });

  it('si falla al guardar dice por qué y conserva lo escrito', async () => {
    vi.mocked(createService).mockRejectedValue(new AppError('NETWORK', 'Sin conexión'));
    await openSection();
    click('Agregar');
    type('Nombre', 'Cejas');
    type('Precio ($)', '8000');
    click('Guardar');
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión');
    expect(screen.getByLabelText('Nombre')).toHaveValue('Cejas');
  });
});

describe('desactivar y activar', () => {
  it('pasa a los desactivados y se puede deshacer', async () => {
    await openSection();
    click(/^Barba/);
    click('Desactivar');
    expect(await screen.findByText('Barba quedó desactivado')).toBeInTheDocument();
    expect(updateService).toHaveBeenCalledWith('barba', { is_active: false });
    await screen.findByRole('list', { name: 'Servicios desactivados' });
    expect(names('Servicios activos')).toEqual(['Corte 30 min $25.000']);
    expect(names('Servicios desactivados')).toEqual(['Barba 20 min $15.000']);

    click('Deshacer');
    expect(await screen.findByText('Barba está activo')).toBeInTheDocument();
    await vi.waitFor(() => expect(names('Servicios activos')).toHaveLength(2));
  });

  it('vuelve a activar uno desactivado', async () => {
    stored = [{ ...BARBA, is_active: false }, CORTE];
    await openSection();
    click(/^Barba/);
    click('Activar');
    await vi.waitFor(() => expect(names('Servicios activos')).toHaveLength(2));
    expect(updateService).toHaveBeenCalledWith('barba', { is_active: true });
  });

  it('si falla, avisa por qué y todo sigue igual', async () => {
    vi.mocked(updateService).mockRejectedValue(new AppError('NETWORK', 'Sin conexión'));
    await openSection();
    click(/^Barba/);
    click('Desactivar');
    expect(await screen.findByText('Sin conexión')).toBeInTheDocument();
    expect(names('Servicios activos')).toHaveLength(2);
  });

  it('con cambios sin guardar no ofrece desactivar', async () => {
    await openSection();
    click(/^Barba/);
    type('Nombre', 'Barba completa');
    expect(screen.queryByRole('button', { name: 'Desactivar' })).not.toBeInTheDocument();
  });
});
