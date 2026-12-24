import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';
import { TextField } from './TextField';

describe('TextField', () => {
  it('asocia la etiqueta y el error con el campo', () => {
    render(<TextField label="Correo" error="Escribe tu correo" />);
    const input = screen.getByLabelText('Correo');
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('Escribe tu correo');
  });

  it('sin error no se marca como inválido', () => {
    render(<TextField label="Correo" />);
    expect(screen.getByLabelText('Correo')).toBeValid();
  });
});

describe('Button', () => {
  it('en espera no se puede tocar', () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Guardar
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Guardar' });
    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('no envía un formulario si no se le pide', () => {
    render(<Button>Guardar</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });
});
