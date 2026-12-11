import { describe, expect, it } from 'vitest';
import {
  begin,
  centre,
  distance,
  feet,
  finished,
  keep,
  leading,
  limit,
  loads,
  other,
  pickUp,
  reach,
  replay,
  setDown,
  shift,
  steps,
  stones,
  undo,
  type Walk,
} from '../../src/ui/infinity-galaxy/tin-can-walk/walk';
function walk(s: Walk, mask: number) {
  for (let i = 0; i < steps; i++) {
    const planted = leading(s),
      foot = other(planted);
    s = setDown(
      pickUp(shift(s, planted), foot),
      stones(s.place, i)[((mask >> i) & 1) === 0 ? 0 : 1],
    );
  }
  return s;
}
describe('Kiki plants one can before lifting the other', () => {
  it('shares weight between both contacts and conserves their moments', () => {
    for (const t of [0, 0.12, 0.34, 0.5, 0.75, 1]) {
      const s = shift(begin(), t),
        [a, b] = loads(s);
      expect(a + b).toBeCloseTo(1);
      expect(a * s.feet[0].x + b * s.feet[1].x).toBeCloseTo(centre(s).x);
      expect(a * s.feet[0].y + b * s.feet[1].y).toBeCloseTo(centre(s).y);
    }
    for (const foot of feet) expect(pickUp(begin(), foot).notice).toBe('heavy');
  });
  it('lets the unloaded foot swing while the planted foot and body stay put', () => {
    const s = pickUp(shift(begin(), 0.93), 0);
    expect(s.raised?.foot).toBe(0);
    expect(loads(s)).toEqual([0, 1]);
    const swing = reach(s, { x: 190, y: 119 });
    if (!swing.raised) throw new Error('The light can should still be raised');
    expect(distance(swing.raised.at, s.feet[1])).toBeCloseTo(limit);
    expect(centre(swing)).toEqual(s.feet[1]);
    expect(shift(swing, 0.1)).toBe(swing);
    expect(setDown(swing, { x: 121, y: 106 }).notice).toBe('grass');
    expect(setDown(swing, s.feet[0]).raised).toBe(null);
  });
  it('keeps the can lifted if the chosen stone is beyond the planted leg’s reach', () => {
    const s = pickUp(shift(begin(), 0), 1);
    const miss = setDown(s, stones(0, 0)[0]);
    expect(miss.notice).toBe('far');
    expect(miss.prints).toEqual([]);
    expect(undo(miss).feet).toEqual(begin().feet);
  });
  it('supports all 32 forks in each garden, with real alternate feet and reversible steps', () => {
    for (const place of feet)
      for (let path = 0; path < 32; path++) {
        const s = walk(begin(place), path);
        expect(finished(s)).toBe(true);
        expect(s.prints.map((p) => p.foot)).toEqual([0, 1, 0, 1, 0]);
        const old = undo(s);
        expect(old.prints).toHaveLength(4);
        expect(old.feet[0]).toEqual(s.prints[4]?.from);
        expect(keep(old)).toBe(old);
      }
  });
  it('keeps independent plant positions and reconstructs every frame of both trails', () => {
    const garden = keep(walk(keep(walk(begin(), 0b10010)), 0b01101));
    expect(garden.kept).toHaveLength(2);
    expect(garden.kept[0]?.prints).not.toEqual(garden.kept[1]?.prints);
    for (const trail of garden.kept)
      for (let i = 0; i <= steps; i++) {
        const frame = replay(trail, i);
        expect(frame.prints).toEqual(trail.prints.slice(0, i));
        const previous = trail.prints[i - 1];
        if (previous) expect(frame.feet[previous.foot]).toEqual(previous.to);
        for (const load of loads(frame)) expect(load).toBeCloseTo(0.5, 12);
      }
  });
});
