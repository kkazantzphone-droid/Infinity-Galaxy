import { it, expect } from 'vitest';
import {
  filledBasket,
  turnBasket,
  brakeBasket,
  pourBowl,
} from '../../src/ui/infinity-galaxy/spinning-basket/spinner';
it('keeps gentle motion wet and sheds water faster under stronger rotation', () => {
  const b = filledBasket(9);
  expect(turnBasket(b, 0.5).onLeaves).toBe(9);
  expect(turnBasket(b, 3).inBowl).toBeGreaterThan(turnBasket(b, 2).inBowl);
});
it('sheds the same water when cranked in the other direction', () => {
  const b = filledBasket(9);
  expect(turnBasket(b, -3).inBowl).toBe(turnBasket(b, 3).inBowl);
  expect(turnBasket(b, -3).angle).not.toBe(turnBasket(b, 3).angle);
});
it('conserves water through coasting, braking and pouring', () => {
  let b = filledBasket(9);
  for (let i = 0; i < 40; i++) {
    b = turnBasket(b, i % 4 === 0 ? 0 : 1);
    expect(b.onLeaves).toBeGreaterThanOrEqual(0);
    expect(b.onLeaves + b.inBowl + b.poured).toBeCloseTo(9);
  }
  expect(pourBowl(b)).toEqual(b);
  b = pourBowl(brakeBasket(b));
  expect(b.poured).toBeCloseTo(9);
  expect(b.inBowl).toBe(0);
});
