import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';
import { SettingsCard } from './SettingsCard';
import { Switch } from './Switch';
import { TextArea } from './TextArea';
import { TextField } from './TextField';

describe.each([
  ['TextField', TextField],
  ['TextArea', TextArea],
])('%s', (_name, TextInput) => {
  it('asocia la etiqueta y el error con el campo', () => {
    render(<TextInput label="Correo" error="Escribe tu correo" />);
    const input = screen.getByLabelText('Correo');
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('Escribe tu correo');
  });

  it('sin error no se marca como inválido', () => {
    render(<TextInput label="Correo" />);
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

describe('Switch', () => {
  it('se reconoce por su etiqueta, recibe el foco y avisa el cambio', () => {
    const onChange = vi.fn();
    render(<Switch label="Trabajo este día" checked={false} onChange={onChange} />);
    const input = screen.getByRole('switch', { name: 'Trabajo este día' });
    expect(input).not.toBeChecked();
    input.focus();
    expect(input).toHaveFocus();
    // Tocar el texto también lo cambia.
    fireEvent.click(screen.getByText('Trabajo este día'));
    expect(onChange).toHaveBeenCalledOnce();
  });
});

describe('SettingsCard', () => {
  it('es una sección con el nombre de su título', () => {
    render(<SettingsCard title="Horario">Lunes</SettingsCard>);
    expect(screen.getByRole('region', { name: 'Horario' })).toHaveTextContent('Lunes');
  });
});
