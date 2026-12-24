import { fireEvent, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { searchClients } from '../api/clients.api';
import { ClientPicker, type ClientSelection } from './ClientPicker';

vi.mock('../api/clients.api');

const CLIENTS = [
  { id: '1', name: 'Carlos Gómez', phone: '+573001234567' },
  { id: '2', name: 'Carlos Ruiz', phone: null },
  { id: '3', name: 'Ángela Peña', phone: '+573109998877' },
];

let selection: ClientSelection | null;

function Picker() {
  const [value, setValue] = useState<ClientSelection | null>(null);
  return (
    <ClientPicker
      value={value}
      onChange={(next) => {
        selection = next;
        setValue(next);
      }}
    />
  );
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => {
  selection = null;
  vi.mocked(searchClients)
    .mockReset()
    .mockImplementation(async (text) => {
      const digits = text.replace(/\D/g, '');
      return CLIENTS.filter(
        (client) =>
          client.name.toLowerCase().includes(text) || (digits && client.phone?.includes(digits)),
      );
    });
  renderWithProviders(<Picker />);
});

describe('ClientPicker', () => {
  it('antes de escribir muestra los clientes recientes', async () => {
    expect(await screen.findByRole('button', { name: /Ángela Peña/ })).toBeInTheDocument();
    expect(searchClients).toHaveBeenCalledWith('');
  });

  it('busca mientras se escribe, con el teléfono de cada uno y la opción de crear al final', async () => {
    await screen.findByRole('button', { name: /Ángela/ });
    type('Cliente', 'carlos');
    await vi.waitFor(() => expect(screen.queryByText('Ángela Peña')).not.toBeInTheDocument());
    const names = screen.getAllByRole('button').map((button) => button.textContent);
    expect(names).toEqual(['Carlos Gómez+573001234567', 'Carlos Ruiz', 'Cliente nuevo: carlos']);
    fireEvent.click(screen.getByRole('button', { name: 'Carlos Ruiz' }));
    expect(selection).toEqual({ kind: 'existing', client: CLIENTS[1] });
  });

  it('crea uno con el nombre escrito y teléfono opcional', async () => {
    type('Cliente', 'Pedro');
    fireEvent.click(await screen.findByRole('button', { name: 'Cliente nuevo: Pedro' }));
    expect(selection).toEqual({ kind: 'new', name: 'Pedro', phone: '' });
    type('Teléfono (opcional)', '320 000 0000');
    expect(selection).toEqual({ kind: 'new', name: 'Pedro', phone: '320 000 0000' });
  });

  it('si escribió un número, lo usa como teléfono', async () => {
    type('Cliente', '320 000 0000');
    fireEvent.click(await screen.findByRole('button', { name: /Cliente nuevo/ }));
    expect(selection).toEqual({ kind: 'new', name: '', phone: '320 000 0000' });
  });

  it('avisa si el teléfono ya es de otro cliente y deja usarlo sin cambiarle el nombre', async () => {
    type('Cliente', 'Pedro');
    fireEvent.click(await screen.findByRole('button', { name: 'Cliente nuevo: Pedro' }));
    type('Teléfono (opcional)', '(300) 123-4567');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'Ese teléfono es de Carlos Gómez. Si guardas así, se usará ese cliente y su nombre cambiará a Pedro.',
    );
    fireEvent.click(within(alert).getByRole('button', { name: 'Usar a Carlos Gómez' }));
    expect(selection).toEqual({ kind: 'existing', client: CLIENTS[0] });
  });
});
