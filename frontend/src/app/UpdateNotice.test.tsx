import { act, fireEvent, render, screen } from '@testing-library/react';
import { useRegisterSW, type RegisterSWOptions } from 'virtual:pwa-register/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { UpdateNotice } from './UpdateNotice';

vi.mock('virtual:pwa-register/react', () => ({ useRegisterSW: vi.fn() }));

const updateServiceWorker = vi.fn(async () => {});
let options: RegisterSWOptions | undefined;

function open(needRefresh: boolean) {
  vi.mocked(useRegisterSW).mockImplementation((received) => {
    options = received;
    return {
      needRefresh: [needRefresh, vi.fn()],
      offlineReady: [false, vi.fn()],
      updateServiceWorker,
    };
  });
  render(<UpdateNotice />);
}

beforeEach(() => vi.clearAllMocks());

it('sin versión nueva no muestra nada', () => {
  open(false);
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

it('avisa que hay una versión nueva y solo actualiza al tocar el botón', () => {
  open(true);
  expect(screen.getByRole('status')).toHaveTextContent('Hay una versión nueva');
  expect(updateServiceWorker).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }));
  expect(updateServiceWorker).toHaveBeenCalledOnce();
});

it('busca una versión nueva al volver a la app, aunque no haya internet', () => {
  const update = vi.fn().mockRejectedValue(new TypeError('sin red'));
  open(false);
  act(() =>
    options?.onRegisteredSW?.('/sw.js', { update } as unknown as ServiceWorkerRegistration),
  );
  const visibility = vi.spyOn(document, 'visibilityState', 'get');

  visibility.mockReturnValue('hidden');
  fireEvent(document, new Event('visibilitychange'));
  expect(update).not.toHaveBeenCalled();

  visibility.mockReturnValue('visible');
  fireEvent(document, new Event('visibilitychange'));
  expect(update).toHaveBeenCalledOnce();
  visibility.mockRestore();
});
