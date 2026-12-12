import { describe, it, expect } from 'vitest';
import {
  bands,
  openAt,
  poseAt,
  period,
} from '../../src/ui/infinity-galaxy/striped-parade/screen';
describe('Nyla’s striped picture parade', () => {
  it('one aligned slit exposes strips from just one pose across the print', () => {
    for (let k = 0; k < 4; k++) {
      expect(bands(k, 1)).toEqual([{ pose: k, left: k, right: k + 1 }]);
      for (let x = -8; x < 8; x += 0.25)
        expect(openAt(x, k, 1)).toBe(poseAt(x) === k);
    }
  });
  it('a mask between two poses exposes the actual fractional parts', () => {
    expect(bands(0.75, 1)).toEqual([
      { pose: 0, left: 0.75, right: 1 },
      { pose: 1, left: 1, right: 1.75 },
    ]);
  });
  it('reverses and wraps at the last stripe without losing a piece', () => {
    expect(bands(-0.5, 1)).toEqual(bands(3.5, 1));
    expect(bands(3.5, 1)).toEqual([
      { pose: 0, left: 0, right: 0.5 },
      { pose: 3, left: 3.5, right: 4 },
    ]);
  });
  it('a wider slit mixes poses and conserves its total open width', () => {
    expect(bands(1, 2).map((b) => b.pose)).toEqual([1, 2]);
    for (const x of [-3.6, 0.2, 3.8])
      for (const w of [0, 0.5, 1, 2, period])
        expect(
          bands(x, w).reduce((sum, b) => sum + b.right - b.left, 0),
        ).toBeCloseTo(w);
  });
});
