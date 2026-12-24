import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('muestra el título de la app', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Barber App' })).toBeInTheDocument();
  });

  it('oculta la franja decorativa a los lectores de pantalla', () => {
    render(<App />);
    expect(screen.getByTestId('barber-stripe')).toHaveAttribute('aria-hidden', 'true');
  });
});
