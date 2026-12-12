import { it, expect } from 'vitest';
import {
  filledBasket,
  turnBasket,
  brakeBasket,
  pourBowl,
} from '../../src/ui/infinity-galaxy/spinning-basket/spinner';
import {
  freshDrive,
  followHand,
  shortTurn,
  waterRadius,
  collectorOuter,
  collectorInner,
  meteredPour,
} from '../../src/ui/infinity-galaxy/spinning-basket/crank';
it('maintains the hand at the true bearing across the angular seam and during a return', () => {
  const initial = freshDrive(8),
    a = followHand(initial, shortTurn(175, -158)),
    b = followHand(a, shortTurn(-158, 170));
  expect(a.hand).toBe(27);
  expect(a.basket.angle).toBe(30);
  expect(b.hand).toBe(-5);
  expect(b.basket.speed).toBeLessThan(0);
  expect(initial).toEqual(freshDrive(8));
});
it('combines partial hand strokes and integrates the same fixed signed spinner impulses', () => {
  const original = freshDrive(10),
    one = followHand(original, 91);
  let small = original;
  for (let i = 0; i < 13; i++) small = followHand(small, 7);
  expect(small).toEqual(one);
  let actual = original.basket;
  for (let i = 0; i < 4; i++) actual = turnBasket(actual, 1.25);
  expect(one.basket).toEqual(actual);
  expect(one.carry).toBe(1);
});
it('paints the collected annulus by area and meters a stopped pour without losing water', () => {
  const wet = followHand(freshDrive(8), 90).basket,
    paused = brakeBasket(wet),
    part = meteredPour(paused, 0.4);
  expect(meteredPour(wet, 1)).toBe(wet);
  expect(part.poured).toBeCloseTo(wet.inBowl * 0.4);
  expect(part.onLeaves + part.inBowl + part.poured).toBeCloseTo(8);
  const r = waterRadius(part.inBowl, 8);
  expect(
    (collectorOuter ** 2 - r * r) / (collectorOuter ** 2 - collectorInner ** 2),
  ).toBeCloseTo(part.inBowl / 8);
  expect(meteredPour(part, 5)).toEqual(pourBowl(part));
});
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
