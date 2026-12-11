import { describe, it, expect } from 'vitest';
import {
  shadowTip,
  meetsMarker,
} from '../../src/ui/infinity-galaxy/sundial-picnic/dial';
function daylight(hour: number, height: number) {
  const result = shadowTip(hour, height);
  if (!result) throw new Error('Expected a daylight shadow');
  return result;
}
describe('Una’s Sundial Picnic', () => {
  it('the morning shadow points west and its afternoon partner east', () => {
    const a = daylight(-3, 1),
      b = daylight(3, 1);
    expect(a.east).toBeLessThan(0);
    expect(a.east).toBeCloseTo(-b.east);
    expect(a.north).toBeCloseTo(b.north);
  });
  it('noon has the shortest shadow and peg height scales the drawing', () => {
    const noon = daylight(0, 1),
      late = daylight(3, 2);
    expect(noon.east).toBe(0);
    expect(noon.north).toBeCloseTo(1);
    expect(late.north).toBeCloseTo(2);
    expect(late.east).toBeCloseTo(2 * Math.SQRT2);
  });
  it('only a real shadow within the chalk mark can ring the picnic bell', () => {
    const mark = { east: 0, north: 1 };
    expect(meetsMarker(shadowTip(0, 1), mark, 0.12)).toBe(true);
    expect(meetsMarker(shadowTip(2, 1), mark, 0.12)).toBe(false);
    expect(meetsMarker(shadowTip(6, 1), mark, 0.12)).toBe(false);
  });
});
