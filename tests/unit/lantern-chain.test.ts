import { expect, it } from 'vitest';
import { hang } from '../../src/ui/infinity-galaxy/lantern-chain/chain';
it('keeps both ends on their posts and lanterns spaced along the chain', () => {
  const line = hang(8, 10);
  expect(line(0).x).toBeCloseTo(0);
  expect(line(1).x).toBeCloseTo(8);
  expect(line(0).y).toBe(0);
  expect(line(1).y).toBe(0);
  let sum = 0;
  for (let i = 1; i <= 200; i++) {
    const p = line((i - 1) / 200),
      q = line(i / 200);
    sum += Math.hypot(q.x - p.x, q.y - p.y);
  }
  expect(sum).toBeCloseTo(10, 3);
});
it('lowers the middle with more slack and raises it by widening the posts', () => {
  expect(hang(8, 12)(0.5).y).toBeGreaterThan(hang(8, 10)(0.5).y);
  expect(hang(9, 10)(0.5).y).toBeLessThan(hang(8, 10)(0.5).y);
  expect(hang(8, 8)(0.5)).toEqual({ x: 4, y: 0 });
  expect(() => hang(9, 8)).toThrow();
});
