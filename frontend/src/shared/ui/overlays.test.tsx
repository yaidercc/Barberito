import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useNow } from '@/shared/hooks/useNow';
import { useToast } from '@/shared/hooks/useToast';
import { Sheet } from './Sheet';
import { Tabs } from './Tabs';
import { ToastProvider } from './ToastProvider';

beforeEach(() => vi.useFakeTimers({ now: new Date('2026-11-16T15:00:40Z') }));
afterEach(() => vi.useRealTimers());

describe('Sheet', () => {
  function tapOutside() {
    const dialog = screen.getByRole('dialog');
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
  }

  it('se cierra con el botón, con Esc y tocando afuera', () => {
    const onClose = vi.fn();
    render(
      <Sheet title="Agendar" onClose={onClose}>
        contenido
      </Sheet>,
    );
    expect(screen.getByRole('dialog', { name: 'Agendar' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    tapOutside();
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('tocar el contenido no lo cierra, ni soltar afuera un toque que empezó adentro', () => {
    const onClose = vi.fn();
    render(
      <Sheet title="Agendar" onClose={onClose}>
        contenido
      </Sheet>,
    );
    fireEvent.pointerDown(screen.getByText('contenido'));
    fireEvent.click(screen.getByText('contenido'));
    fireEvent.click(screen.getByRole('dialog'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('con algo escrito, tocar afuera no lo cierra', () => {
    const onClose = vi.fn();
    render(
      <Sheet title="Agendar" onClose={onClose} dirty>
        contenido
      </Sheet>,
    );
    tapOutside();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('avisos', () => {
  function Trigger({ onUndo }: { onUndo: () => void }) {
    const showToast = useToast();
    return (
      <button
        onClick={() =>
          showToast({
            message: 'Cita cancelada',
            actions: [{ label: 'Deshacer', onClick: onUndo }],
          })
        }
      >
        Cancelar
      </button>
    );
  }

  function setup() {
    const onUndo = vi.fn();
    render(
      <ToastProvider>
        <Trigger onUndo={onUndo} />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    return onUndo;
  }

  it('se anuncia, dura al menos 6 segundos y luego se va', () => {
    setup();
    expect(screen.getByRole('status')).toHaveTextContent('Cita cancelada');
    act(() => vi.advanceTimersByTime(6_000));
    expect(screen.getByText('Cita cancelada')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(3_000));
    expect(screen.queryByText('Cita cancelada')).not.toBeInTheDocument();
  });

  it('"Deshacer" ejecuta la acción una vez y quita el aviso', () => {
    const onUndo = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(onUndo).toHaveBeenCalledOnce();
    expect(screen.queryByText('Cita cancelada')).not.toBeInTheDocument();
  });

  it('con dos acciones, cada una hace lo suyo y quita el aviso', () => {
    const onCopy = vi.fn();
    const onUndo = vi.fn();
    function Two() {
      const showToast = useToast();
      const actions = [
        { label: 'Copiar confirmación', onClick: onCopy },
        { label: 'Deshacer', onClick: onUndo },
      ];
      return <button onClick={() => showToast({ message: 'Cita', actions })}>Agendar</button>;
    }
    render(
      <ToastProvider>
        <Two />
      </ToastProvider>,
    );
    const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
    click('Agendar');
    click('Copiar confirmación');
    expect(onCopy).toHaveBeenCalledOnce();
    expect(onUndo).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    click('Agendar');
    click('Deshacer');
    expect(onUndo).toHaveBeenCalledOnce();
    expect(onCopy).toHaveBeenCalledOnce();
  });

  it('sin acciones solo muestra el mensaje', () => {
    function Plain() {
      const showToast = useToast();
      return <button onClick={() => showToast({ message: 'Guardado' })}>Guardar</button>;
    }
    render(
      <ToastProvider>
        <Plain />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Guardado');
    expect(status.querySelector('button')).toBeNull();
  });

  it('un aviso nuevo reinicia el tiempo', () => {
    setup();
    act(() => vi.advanceTimersByTime(7_000));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    act(() => vi.advanceTimersByTime(7_000));
    expect(screen.getByText('Cita cancelada')).toBeInTheDocument();
  });
});

describe('Tabs', () => {
  it('marca la opción actual y avisa el cambio', () => {
    const onChange = vi.fn();
    const options = [
      { value: 'dia', label: 'Día' },
      { value: 'mes', label: 'Mes' },
    ] as const;
    render(<Tabs label="Vista" options={options} value="dia" onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Día' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Mes' }));
    expect(onChange).toHaveBeenCalledWith('mes');
  });
});

describe('useNow', () => {
  it('cambia al empezar cada minuto', () => {
    const { result } = renderHook(() => useNow());
    act(() => vi.advanceTimersByTime(19_000));
    expect(result.current).toEqual(new Date('2026-11-16T15:00:00Z'));
    act(() => vi.advanceTimersByTime(1_000));
    expect(result.current).toEqual(new Date('2026-11-16T15:01:00Z'));
    act(() => vi.advanceTimersByTime(60_000));
    expect(result.current).toEqual(new Date('2026-11-16T15:02:00Z'));
  });

  it('se pone al día al volver a la app', () => {
    const { result } = renderHook(() => useNow());
    vi.setSystemTime(new Date('2026-11-17T12:00:00Z'));
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(result.current).toEqual(new Date('2026-11-17T12:00:00Z'));
  });
});

describe('useDebouncedValue', () => {
  it('espera a que se deje de escribir', () => {
    const { result, rerender } = renderHook(({ text }) => useDebouncedValue(text), {
      initialProps: { text: '' },
    });
    rerender({ text: 'car' });
    act(() => vi.advanceTimersByTime(200));
    rerender({ text: 'carlos' });
    act(() => vi.advanceTimersByTime(200));
    expect(result.current).toBe('');
    act(() => vi.advanceTimersByTime(50));
    expect(result.current).toBe('carlos');
  });
});
