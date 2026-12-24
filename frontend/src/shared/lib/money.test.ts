import { expect, it } from 'vitest';
import { formatMoney } from './money';

it.each([
  [0, '$0'],
  [5000, '$5.000'],
  [25000, '$25.000'],
  [1250000, '$1.250.000'],
])('formatMoney(%d)', (amount, text) => {
  expect(formatMoney(amount)).toBe(text);
});
