import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { at, TIMEZONE } from '@/test/agenda';
import { installClipboard } from '@/test/clipboard';
import { buildConfirmationText, type ConfirmationData } from '../lib/confirmation-text';
import { CopyConfirmationButton } from './CopyConfirmationButton';

const DATA: ConfirmationData = {
  shopName: 'Barbería Cabrera',
  note: 'Llega 5 minutos antes.',
  clientName: 'Carlos Gómez',
  serviceName: 'Corte + barba',
  price: 35000,
  startsAt: at('16:00'),
  timezone: TIMEZONE,
};
const TEXT = buildConfirmationText(DATA);

const copy = () => fireEvent.click(screen.getByRole('button', { name: 'Copiar confirmación' }));

afterEach(() => vi.unstubAllGlobals());

describe('CopyConfirmationButton', () => {
  it('copia el texto completo y lo anuncia', async () => {
    const writeText = installClipboard();
    render(<CopyConfirmationButton data={DATA} />);
    copy();
    expect(await screen.findByText('Copiado')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Copiado');
    expect(writeText).toHaveBeenCalledExactlyOnceWith(TEXT);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it.each([
    ['el navegador lo niega', () => installClipboard().mockRejectedValue(new Error('denegado'))],
    ['no hay portapapeles', () => undefined],
  ])('si %s, muestra el texto para copiarlo a mano', async (_case, prepare) => {
    prepare();
    render(<CopyConfirmationButton data={DATA} />);
    copy();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo copiar. Cópialo a mano:',
    );
    expect(screen.queryByText('Copiado')).not.toBeInTheDocument();

    const field = screen.getByRole<HTMLTextAreaElement>('textbox', {
      name: 'Texto de la confirmación',
    });
    expect(field).toHaveValue(TEXT);
    expect(field).toHaveAttribute('readonly');
    field.setSelectionRange(0, 0);
    fireEvent.focus(field);
    expect(field.value.slice(field.selectionStart, field.selectionEnd)).toBe(TEXT);
  });

  it('si al reintentar sí copia, quita el texto', async () => {
    const writeText = installClipboard().mockRejectedValueOnce(new Error('denegado'));
    render(<CopyConfirmationButton data={DATA} />);
    copy();
    await screen.findByRole('textbox');
    copy();
    expect(await screen.findByText('Copiado')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(writeText).toHaveBeenCalledTimes(2);
  });
});
