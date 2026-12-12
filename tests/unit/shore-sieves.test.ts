import { describe, it, expect } from 'vitest';
import {
  apertures,
  fits,
  refill,
  scoop,
  shake,
  sorted,
  toggle,
} from '../../src/ui/infinity-galaxy/shore-sieves/sifting';
describe('two beach sieves over a sand tray', () => {
  it('requires both aperture clearance and alignment', () => {
    const holes = apertures(0, 0);
    expect(fits(145, 16, holes, 24)).toBe(true);
    expect(fits(150, 16, holes, 24)).toBe(false);
    expect(fits(145, 16, holes, 12)).toBe(false);
    expect(fits(145, 6, holes, 12)).toBe(true);
    expect(fits(145, 32, holes, 24)).toBe(false);
  });
  it('sorts both actual handfuls and conserves every shell, stone and grain', () => {
    for (const beach of ['pearl', 'coral'] as const) {
      const start = scoop(beach);
      let bowl = start;
      for (const x of [-34, 34, -34]) bowl = shake(bowl, x);
      expect(sorted(bowl)).toBe(true);
      expect(bowl.pieces.map((p) => p.id)).toEqual(
        start.pieces.map((p) => p.id),
      );
      expect(
        [0, 1, 2].map((n) => bowl.pieces.filter((p) => p.level === n).length),
      ).toEqual([2, 3, 4]);
      expect(refill(bowl)).toEqual(start);
    }
  });
  it('a small mesh on top retains a mixed catch and can be rehung', () => {
    let b = toggle(scoop('coral'));
    for (const x of [-34, 34, -34]) b = shake(b, x);
    expect(sorted(b)).toBe(false);
    expect(b.pieces.filter((p) => p.level === 0).map((p) => p.kind)).toContain(
      'glass',
    );
    expect(b.pieces.filter((p) => p.level === 2)).toHaveLength(4);
    expect(toggle(b)).toEqual(scoop('coral'));
  });
  it('does not drop stationary or oversized pieces through frames', () => {
    const start = scoop('pearl');
    expect(shake(start, 0)).toBe(start);
    const fast = shake(start, 90);
    let slow = start;
    for (let i = 1; i <= 34; i++) slow = shake(slow, i);
    expect(fast).toEqual(slow);
    expect(fast.offset).toBe(34);
    expect(
      fast.pieces.filter((p) => p.kind === 'shell').every((p) => p.level === 0),
    ).toBe(true);
  });
});
