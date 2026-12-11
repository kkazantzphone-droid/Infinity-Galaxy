import { describe, it, expect } from 'vitest';
import {
  empty,
  soil,
  shower,
  showGarden,
  course,
  startingLand,
} from '../../src/ui/infinity-galaxy/rain-garden/terrain';
describe('a child-shaped watershed', () => {
  it('conserves the soil in the barrow and the land and protects roots and spring', () => {
    const s = empty(),
      dig = soil(s, 6),
      tip = soil(dig, 0);
    const total = (land: readonly number[]) => land.reduce((a, b) => a + b, 0);
    expect(total(dig.land) + 1).toBe(total(s.land));
    expect(total(tip.land)).toBe(total(s.land));
    expect(dig.heldFrom).toBe(6);
    expect(tip.heldFrom).toBeNull();
    expect(soil(dig, 6).land).toEqual(s.land);
    expect(soil(dig, 10).heldFrom).toBe(6);
    expect(soil(s, 2).land).toBe(s.land);
    expect(shower(dig).watered).toEqual([]);
  });
  it('ponds uphill, runs around equal terraces and waters the actual roots', () => {
    expect(course(startingLand, false)).toEqual({ path: [2, 7], sink: 7 });
    let s = soil(soil(empty(), 6), 0);
    s = shower(s);
    expect(s.last).toEqual([{ path: [2, 7, 6, 5, 10], sink: 10 }]);
    expect(showGarden(s).finished).toBe(false);
    s = shower(soil(soil(s, 8), 4));
    expect(s.watered.sort()).toEqual([10, 14]);
    expect(s.courses.map((r) => r.path)).toEqual([
      [2, 7, 6, 5, 10],
      [2, 7, 8, 9, 14],
    ]);
    const ended = showGarden(s);
    expect(ended.finished).toBe(true);
    expect(ended.land).toEqual(s.land);
  });
  it('can open an entirely different course through the bottom of the meadow', () => {
    let s = empty();
    for (const n of [12, 12, 13]) s = soil(soil(s, n), 0);
    expect(shower(s).last).toEqual([{ path: [2, 7, 12, 13, 14], sink: 14 }]);
    s = shower(soil(soil(s, 11), 4));
    expect(s.last.map((r) => r.sink).sort()).toEqual([10, 14]);
  });
});
