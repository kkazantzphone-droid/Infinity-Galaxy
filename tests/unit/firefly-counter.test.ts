import { it, expect } from 'vitest';
import {
  emptyCounter,
  clickWheel,
  counted,
} from '../../src/ui/infinity-galaxy/firefly-counter/wheels';
it('keeps the lantern wheel still until the peg passes the seam', () => {
  const one = clickWheel(emptyCounter, 3, 1),
    two = clickWheel(one, 3, 1);
  expect(two).toEqual({ flashes: 2, lanterns: 0 });
  expect(clickWheel(two, 3, 1)).toEqual({ flashes: 0, lanterns: 1 });
});
it('borrows the same group when the child turns back over the seam', () => {
  for (const size of [3, 5] as const) {
    let w = emptyCounter;
    for (let i = 1; i <= 5 * size - 1; i++) {
      const next = clickWheel(w, size, 1);
      expect(counted(next, size)).toBe(i);
      expect(clickWheel(next, size, -1)).toEqual(w);
      w = next;
    }
    expect(clickWheel(w, size, 1)).toEqual(w);
    expect(clickWheel(emptyCounter, size, -1)).toEqual(emptyCounter);
  }
});
it('keeps a different number of loose flashes for the same total on different wheels', () => {
  const snapshot = (size: 3 | 5) =>
    Array.from({ length: 7 }).reduce<typeof emptyCounter>(
      (w) => clickWheel(w, size, 1),
      emptyCounter,
    );
  expect(snapshot(3)).toEqual({ lanterns: 2, flashes: 1 });
  expect(snapshot(5)).toEqual({ lanterns: 1, flashes: 2 });
});
