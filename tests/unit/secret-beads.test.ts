import { expect, it } from 'vitest';
import {
  weigh,
  remaining,
} from '../../src/ui/infinity-galaxy/secret-beads/scale';
import type { Place } from '../../src/ui/infinity-galaxy/secret-beads/scale';
const ids = Array.from({ length: 9 }, (_, i) => i);
it('a single bead tips its own pan regardless of the core', () => {
  expect(weigh(['left', 'tray'], 0, 'hollow')).toBe('left');
  expect(weigh(['tray', 'right'], 1, 'solid')).toBe('right');
});
it('keeps all explanations after an uninformative comparison', () => {
  const places: Place[] = ids.map((i) =>
    i < 2 ? 'left' : i === 2 ? 'right' : 'tray',
  );
  expect(remaining(ids, places, 'left', 'solid')).toEqual(ids);
});
it('isolates every heavy or light bead from two observed equal-count comparisons', () => {
  for (const core of ['solid', 'hollow'] as const)
    for (const secret of ids) {
      const first: Place[] = ids.map((i) =>
        i < 3 ? 'left' : i < 6 ? 'right' : 'tray',
      );
      const possible = remaining(ids, first, weigh(first, secret, core), core);
      expect(possible).toHaveLength(3);
      const second: Place[] = ids.map((i) =>
        i === possible[0] ? 'left' : i === possible[1] ? 'right' : 'tray',
      );
      expect(
        remaining(possible, second, weigh(second, secret, core), core),
      ).toEqual([secret]);
    }
});
