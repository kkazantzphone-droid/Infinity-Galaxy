import { describe, it, expect } from 'vitest';
import {
  areaAt,
  choose,
  flap,
  floatAt,
  foldAngle,
  launch,
  lift,
  rim,
  sail,
  seat,
  shape,
  start,
  type Passenger,
  type Pond,
} from '../../src/ui/infinity-galaxy/foil-boat-pond/hull';
function fill(s: Pond, guests: Passenger[]) {
  for (const guest of guests) s = seat(s, guest);
  return s;
}
describe('Faye’s folded foil hulls', () => {
  it('preserves both material lengths and follows the actual fold point', () => {
    const h = { left: 32.7, right: 57 };
    for (const side of ['left', 'right'] as const) {
      const p = rim(h, side);
      expect(Math.hypot(p.x - (side === 'left' ? -50 : 50), p.y)).toBeCloseTo(
        flap,
      );
      expect(foldAngle(side, p.x, p.y)).toBeCloseTo(h[side]);
    }
    expect(rim(h, 'left').y).toBeGreaterThan(rim(h, 'right').y);
  });
  it('balances displacement continuously and spills over the lower of two unequal lips', () => {
    const h = { left: 29, right: 24 },
      light = floatAt(h, ['duck', 'frog']),
      heavy = floatAt(h, ['turtle', 'cat']);
    expect(light.wet).toBe(false);
    expect(heavy.wet).toBe(true);
    expect(heavy.side).toBe('right');
    expect(heavy.draft).toBeGreaterThan(light.draft);
    expect(areaAt(h, light.draft)).toBeCloseTo(light.load, 5);
    expect(areaAt(h, heavy.lip)).toBeCloseTo(heavy.capacity, 8);
    expect(heavy.watervolume).toBeCloseTo(heavy.load - heavy.capacity);
  });
  it('floods a boat that takes on too much weight while afloat and keeps its folds and guests during the rescue', () => {
    let s = launch(start());
    expect(s.phase).toBe('afloat');
    s = seat(s, 'turtle');
    expect(s.phase).toBe('flooded');
    expect(shape(s, 'left', 50)).toBe(s);
    s = lift(s);
    expect(s.hull.left).toBe(9);
    expect(s.cargo).toEqual(['turtle']);
    s = shape(shape(s, 'left', 54.3), 'right', 63.2);
    s = launch(s);
    expect(s.phase).toBe('afloat');
    expect(sail(s).note).toBe('guests');
  });
  it('preserves two different personal foil folds, cargo orders and actual loaded waterlines', () => {
    let s = shape(shape(start(), 'left', 46.2), 'right', 31.7);
    s = launch(fill(s, ['frog', 'duck']));
    s = sail(s);
    expect(s.stop).toBe('willow');
    expect(s.made[0]?.cargo).toEqual(['frog', 'duck']);
    s = shape(shape(s, 'left', 73), 'right', 66);
    s = launch(fill(s, ['turtle', 'cat', 'frog']));
    s = sail(s);
    expect(s.phase).toBe('fair');
    expect(s.made).toHaveLength(2);
    expect(s.made[1]?.cargo).toEqual(['turtle', 'cat', 'frog']);
    for (const item of s.made)
      expect(item.water).toEqual(floatAt(item.hull, item.cargo));
    expect(choose(s, 1).made).toBe(s.made);
    expect(choose(s, 1).selected).toBe(1);
    expect(s.made[0]?.hull).toEqual({ left: 46.2, right: 31.7 });
  });
});
