import { describe, expect, it } from 'vitest';
import { calcDiscountRate, type Tier } from '../src/discount';

type Case = [
  id: number,
  name: string,
  tier: Tier,
  subtotal: number,
  promo: number,
  expected: number,
];

describe('calcDiscountRate', () => {
  it.each<[number, Tier, number]>([
    [1, 'basic', 0],
    [2, 'silver', 0.05],
    [3, 'gold', 0.1],
  ])('#%i: базова ставка %s без promo', (_id, tier, expected) => {
    expect(calcDiscountRate(tier, 1000)).toBeCloseTo(expected);
  });

  it.each<Case>([
    [4, 'нижче межі суми', 'basic', 1999, 0, 0],
    [5, 'рівно на межі суми', 'basic', 2000, 0, 0.05],
    [6, 'вище межі суми', 'basic', 2001, 0, 0.05],
    [7, 'межа разом зі ставкою tier', 'gold', 2000, 0, 0.15],
    [8, 'promo додається', 'basic', 1000, 0.1, 0.1],
    [9, 'усі три складники', 'silver', 2001, 0.02, 0.12],
    [10, 'нижче обмеження', 'gold', 1000, 0.14, 0.24],
    [11, 'рівно на обмеженні', 'gold', 1000, 0.15, 0.25],
    [12, 'вище обмеження', 'gold', 1000, 0.2, 0.25],
    [13, 'обмеження з надбавкою за суму', 'gold', 2001, 0.15, 0.25],
  ])('#%i: %s', (_id, _name, tier, subtotal, promo, expected) => {
    expect(calcDiscountRate(tier, subtotal, promo)).toBeCloseTo(expected);
  });

  it.each<[number, Tier, number, number]>([
    [14, 'basic', 1000, -0.01],
    [15, 'gold', 2001, -0.5],
  ])(
    '#%i: від’ємний promo кидає INVALID_PROMO',
    (_id, tier, subtotal, promo) => {
      expect(() => calcDiscountRate(tier, subtotal, promo)).toThrow(
        'INVALID_PROMO',
      );
    },
  );
});
