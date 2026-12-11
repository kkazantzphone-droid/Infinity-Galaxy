import { expect, it } from 'vitest';
import {
  atHome,
  atFestival,
  carry,
  nextCarry,
  stands,
  type Tower,
} from '../../src/ui/infinity-galaxy/bell-tower/tower';
it('never rests a wide bell on a narrower one or disturbs a covered bell', () => {
  const first = carry(atHome, 0, 2);
  expect(first).toEqual([2, 0, 0]);
  expect(carry(first, 0, 2)).toBe(first);
  expect(carry(first, 1, 0)).toBe(first);
  expect(carry(first, 2, 0)).toEqual(atHome);
});
it('guides all twenty-seven legal bell arrangements to the festival', () => {
  for (const a of stands)
    for (const b of stands)
      for (const c of stands) {
        let bells: Tower = [a, b, c];
        let moves = 0;
        while (!atFestival(bells)) {
          const cue = nextCarry(bells);
          if (!cue) throw new Error('Missing festival route');
          bells = carry(bells, ...cue);
          expect(++moves).toBeLessThanOrEqual(7);
        }
        if (a === 0 && b === 0 && c === 0) expect(moves).toBe(7);
      }
});
