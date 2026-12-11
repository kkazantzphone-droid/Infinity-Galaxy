import { describe, it, expect } from 'vitest';
import {
  addPeg,
  check,
  coordinates,
  fence,
  flock,
  grazingRoute,
  hull,
  walk,
} from '../../src/ui/infinity-galaxy/meadow-fences/pasture';
describe('a stretched meadow ribbon', () => {
  it('keeps only outward corners, independent of wrapping order', () => {
    const shape = fence([0, 5, 10, 11, 1, 6, 6]);
    expect(coordinates(shape)).toBe('66,94 180,94 180,320 66,320');
    expect(hull([])).toEqual([]);
    expect(addPeg([0, 1, 11, 10], 6).result).toBe('inside');
    expect(addPeg([0, 10], 1).result).toBe('stretch');
    expect(addPeg([0, 10], 10).pins).toEqual([0, 10]);
  });
  it('keeps two different safe pastures for each lamb', () => {
    for (const cream of [
      [0, 1, 11, 10],
      [0, 2, 11, 10],
    ])
      for (const dark of [
        [3, 4, 14, 13],
        [2, 4, 14, 13],
      ]) {
        expect(check('cream', cream)).toBe('ready');
        expect(check('charcoal', dark, fence(cream))).toBe('ready');
      }
  });
  it('leaves the duck and its shoreline free and guards the lamb and clover', () => {
    expect(check('cream', [0, 10])).toBe('short');
    expect(check('cream', [0, 4, 14, 10])).toBe('pond');
    expect(check('cream', [0, 2, 12, 10])).toBe('pond');
    expect(check('cream', [0, 10, 2])).toBe('clover');
    expect(check('cream', [0, 10, 5, 11])).toBe('lamb');
    expect(check('charcoal', [3, 4, 14, 13], fence([3, 4, 14, 13]))).toBe(
      'overlap',
    );
  });
  it('walks along an authored pen route to each original patch of clover', () => {
    for (const [name, first, second] of [
      ['cream', [0, 1, 11, 10], [0, 2, 11, 10]],
      ['charcoal', [3, 4, 14, 13], [2, 4, 14, 13]],
    ] as const) {
      const path = grazingRoute(name, fence(first));
      const alternate = grazingRoute(name, fence(second));
      expect(path[0]).toEqual(flock[name].hoof);
      expect(path[2]).toEqual(flock[name].clover);
      expect(path[1]).not.toEqual(alternate[1]);
      expect(walk(path, 0.5)).toEqual(path[1]);
      expect(walk(path, 1)).toEqual(flock[name].clover);
      for (const shape of [first, second]) {
        const pen = fence(shape),
          route = grazingRoute(name, pen);
        for (let step = 0; step <= 20; step++) {
          const hoof = walk(route, step / 20);
          expect(coordinates(hull([...pen, hoof]))).toEqual(coordinates(pen));
        }
      }
    }
  });
});
