import { describe, expect, it } from 'vitest';
import { serviceSchema } from './service-schema';

const valid = { name: 'Cejas', duration_min: '10', price: '8000', color: 'red' };

function check(changes: Partial<typeof valid>, takenNames: string[] = []) {
  const result = serviceSchema(takenNames).safeParse({ ...valid, ...changes });
  return result.success ? result.data : result.error.issues[0]?.message;
}

describe('serviceSchema', () => {
  it('convierte los textos en números y quita los espacios del nombre', () => {
    expect(check({ name: ' Cejas ' })).toEqual({
      name: 'Cejas',
      duration_min: 10,
      price: 8000,
      color: 'red',
    });
  });

  it.each(['25000', '25.000', '$25.000', '$ 25.000 '])('entiende el precio "%s"', (price) => {
    expect(check({ price })).toMatchObject({ price: 25000 });
  });

  it.each(['0', '9.999.999'])('acepta el precio %s', (price) => {
    expect(check({ price })).toBeTypeOf('object');
  });

  it.each([
    ['', 'Escribe el precio'],
    ['-5000', 'Escribe solo números'],
    ['25000,50', 'Escribe solo números'],
    ['10000000', 'El precio puede ser hasta $9.999.999'],
  ])('rechaza el precio "%s"', (price, message) => {
    expect(check({ price })).toBe(message);
  });

  it.each(['5', '480'])('acepta %s minutos', (duration_min) => {
    expect(check({ duration_min })).toBeTypeOf('object');
  });

  it.each([
    ['', 'Escribe la duración'],
    ['0', 'Debe durar entre 5 y 480 minutos'],
    ['485', 'Debe durar entre 5 y 480 minutos'],
    ['32', 'Escribe la duración de 5 en 5 minutos'],
    ['7.5', 'Escribe solo números'],
  ])('rechaza la duración "%s"', (duration_min, message) => {
    expect(check({ duration_min })).toBe(message);
  });

  it.each([
    ['  ', 'Escribe el nombre'],
    ['A', 'Escribe al menos 2 letras'],
    ['a'.repeat(81), 'Escribe máximo 80 letras'],
  ])('rechaza el nombre "%s"', (name, message) => {
    expect(check({ name })).toBe(message);
  });

  it.each(['corte', ' CORTE ', 'Córte'])('"%s" repite el nombre de "Corte"', (name) => {
    expect(check({ name }, ['Corte'])).toBe('Ya tienes un servicio con ese nombre');
  });

  it('"Corte + barba" no repite "Corte"', () => {
    expect(check({ name: 'Corte + barba' }, ['Corte'])).toBeTypeOf('object');
  });
});
