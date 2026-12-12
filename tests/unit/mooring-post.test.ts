import { expect, it } from 'vitest';
import {
  drift,
  holdingForce,
} from '../../src/ui/infinity-galaxy/mooring-post/line';
it('gives a straight line only its tail tension and a loose end no grip', () => {
  expect(holdingForce(0, 1)).toBe(1);
  expect(holdingForce(3, 0)).toBe(0);
});
it('holds the heavier ferry with more contact around the same fixed post', () => {
  expect(drift(2, 4, 1, 1)).toBeGreaterThan(2);
  expect(drift(2, 4, 2, 1)).toBe(2);
  expect(drift(2, 4, 2, 0.2)).toBeGreaterThan(2);
});
it('holds where the ferry already is and catches overshoot at the soft end stop', () => {
  expect(drift(5, 2, 2, 1)).toBe(5);
  expect(drift(11, 4, 0, 0)).toBe(12);
});
