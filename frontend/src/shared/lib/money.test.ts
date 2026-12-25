import { expect, it } from 'vitest';
import { formatMoney, formatShortMoney } from './money';

it.each([
  [0, '$0'],
  [5000, '$5.000'],
  [25000, '$25.000'],
  [1250000, '$1.250.000'],
])('formatMoney(%d)', (amount, text) => {
  expect(formatMoney(amount)).toBe(text);
});

it.each([
  [0, '0'],
  [800, '800'],
  [15000, '15k'],
  [27500, '27,5k'],
  [125000, '125k'],
  [112500, '113k'],
  [999000, '999k'],
  [999999, '1M'],
  [1250000, '1,25M'],
  [12500000, '12,5M'],
])('formatShortMoney(%d)', (amount, text) => {
  expect(formatShortMoney(amount)).toBe(text);
});
