import { describe, it, expect } from 'vitest';
import {
  clean,
  drop,
  comb,
  outline,
  printable,
} from '../../src/ui/infinity-galaxy/marbling-pond/ink';
describe('floating pigment', () => {
  const first = drop(clean, 0, { x: 60, y: 45 });
  const second = drop(first, 1, { x: 60, y: 45 });
  it('opens a new patch inside a previous drop without consuming its colour', () => {
    expect(second.pools.map((p) => p.colour)).toEqual([0, 1]);
    expect(second.pools[0]?.edge[0]?.x).toBeGreaterThan(
      first.pools[0]?.edge[0]?.x ?? 0,
    );
    expect(first.pools).toHaveLength(1);
  });
  it('prints only after two colours and a real comb stroke', () => {
    expect(comb(clean, 'down')).toBe(clean);
    expect(printable(second)).toBe(false);
    expect(printable(comb(first, 'right'))).toBe(false);
    const right = comb(second, 'right'),
      up = comb(second, 'up');
    expect(printable(right)).toBe(true);
    expect(outline(right.pools[0]?.edge ?? [])).not.toBe(
      outline(up.pools[0]?.edge ?? []),
    );
    expect(outline(right.pools[0]?.edge ?? [])).not.toBe(
      outline(second.pools[0]?.edge ?? []),
    );
  });
});
