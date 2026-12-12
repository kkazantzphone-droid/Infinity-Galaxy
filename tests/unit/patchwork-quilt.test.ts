import { describe, it, expect } from 'vitest';
import {
  covered,
  footprint,
  place,
} from '../../src/ui/infinity-galaxy/patchwork-quilt/patch';
describe('Ivy’s Patchwork Quilt', () => {
  it('two half-turned corners cover a three-by-two cradle', () => {
    const first = place([], 'leaf', 0, 0, 0, 3, 2);
    expect(covered(first, 3, 2)).toBe(false);
    expect(covered(place(first, 'berry', 2, 1, 0, 3, 2), 3, 2)).toBe(true);
  });
  it('a blocked or overhanging move keeps all stitches in their previous cells', () => {
    const a = place([], 'leaf', 0, 0, 0, 3, 2);
    expect(place(a, 'berry', 0, 0, 0, 3, 2)).toBe(a);
    expect(place(a, 'leaf', 0, 2, 1, 3, 2)).toBe(a);
    expect(place(a, 'leaf', 1, 1, 0, 3, 2)).toHaveLength(1);
  });
  it('two striped patches and two corners cover the larger cot', () => {
    const a = place([], 'ray', 1, 0, 0, 4, 3);
    const b = place(a, 'rain', 0, 1, 2, 4, 3);
    const c = place(b, 'leaf', 0, 1, 0, 4, 3);
    expect(covered(place(c, 'berry', 2, 2, 0, 4, 3), 4, 3)).toBe(true);
    expect(footprint('ray', 4)).toEqual(footprint('ray', 0));
  });
});
