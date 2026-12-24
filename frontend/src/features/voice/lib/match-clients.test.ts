import { describe, expect, it } from 'vitest';
import { matchClients } from './match-clients';

const client = (name: string) => ({ id: name, name, phone: null });
const [gomez, ruiz, mejia, mariana] = [
  'Carlos Gómez',
  'Carlos Ruiz',
  'Andrés Mejía',
  'Mariana López',
].map(client) as [ReturnType<typeof client>, ...ReturnType<typeof client>[]];
const all = [gomez, ruiz!, mejia!, mariana!];

describe('matchClients', () => {
  it.each(['Andrés', 'andres', 'ANDRÉS MEJIA', 'Mejía', 'Andrés Mej'])(
    'con "%s" escoge a Andrés Mejía',
    (name) => {
      expect(matchClients(name, all)).toEqual({
        selection: { kind: 'existing', client: mejia },
        options: [],
      });
    },
  );

  it('con el apellido distingue entre dos con el mismo nombre', () => {
    expect(matchClients('Carlos Gómez', all).selection).toEqual({
      kind: 'existing',
      client: gomez,
    });
  });

  it('si pueden ser varios, no escoge', () => {
    expect(matchClients('Carlos', all)).toEqual({ selection: null, options: [gomez, ruiz] });
  });

  it('con el apellido mal oído ofrece a los del mismo nombre', () => {
    expect(matchClients('Carlos Gomes', all)).toEqual({ selection: null, options: [gomez, ruiz] });
  });

  it('"Ana" no es Mariana: es un cliente nuevo', () => {
    expect(matchClients('Ana', all)).toEqual({
      selection: { kind: 'new', name: 'Ana', phone: '' },
      options: [],
    });
  });

  it('sin nombre no propone a nadie', () => {
    expect(matchClients(null, all)).toEqual({ selection: null, options: [] });
  });

  it('ofrece máximo 5', () => {
    const many = Array.from({ length: 8 }, (_, index) => client(`Juan ${index}`));
    expect(matchClients('Juan', many).options).toHaveLength(5);
  });
});
