import { describe, expect, it } from 'vitest';
import {
  alongWake,
  coves,
  duckPose,
  launch,
  origin,
  onWater,
  row,
  rowPair,
  type Cove,
  type Paddle,
  type Trip,
} from '../../src/ui/infinity-galaxy/duckling-canoe/rowing';
const last = (t: Trip) => t.wake[t.wake.length - 1] ?? origin;
const repeat = (t: Trip, p: Paddle, n: number) => {
  for (let i = 0; i < n; i++) t = row(t, p);
  return t;
};
describe('Moss steers a canoe on the pond', () => {
  it('changes travel and heading in proportion to the separate strokes', () => {
    const t = launch(),
      a = last(row(t, 'left', 0.5)),
      b = last(row(t, 'right', 0.5)),
      straight = last(row(t, 'both')),
      reverse = last(row(t, 'back'));
    expect(a.angle).toBeCloseTo(22.5);
    expect(b.angle).toBeCloseTo(-22.5);
    expect(a.distance).toBeCloseTo(12);
    expect(a.x + b.x).toBeCloseTo(600);
    expect(a.y).toBeCloseTo(b.y);
    expect(straight).toMatchObject({ x: 300, y: 271, angle: 0 });
    expect(reverse.y).toBeGreaterThan(319);
    expect(row(t, 'left', NaN)).toBe(t);
    expect(row(t, 'right', 0)).toBe(t);
    expect(rowPair(t, 1, 1)).toEqual(row(t, 'both'));
    expect(last(rowPair(t, 1, 0.5))).toMatchObject({
      angle: 22.5,
      distance: 36,
    });
    expect(last(rowPair(t, -0.5, 0.5))).toMatchObject({
      angle: -45,
      distance: 0,
      x: 300,
      y: 319,
    });
  });
  it('stops short of the painted island and lets a backward stroke make room', () => {
    const t = repeat(launch(), 'both', 2);
    expect(t.bank).toBeTruthy();
    expect(onWater(t.bank ?? origin)).toBe(false);
    expect(t.wake.every((p) => onWater(p))).toBe(true);
    expect(last(t).y).toBeGreaterThan(245);
    expect(row(t, 'both').wake.length).toBe(t.wake.length);
    const back = row(t, 'back');
    expect(last(back).y - last(t).y).toBeCloseTo(48);
    expect(back.bank).toBeNull();
    expect(t.guests).toEqual([]);
  });
  it.each(['lily', 'willow'] as const)(
    'collects %s first and retains the actual path and follower distances',
    (first) => {
      const second: Cove = first === 'willow' ? 'lily' : 'willow';
      const turn = first === 'willow' ? 'right' : 'left',
        rev = turn === 'right' ? 'left' : 'right';
      const leg = repeat(row(launch(), turn), 'both', 4);
      expect(leg.guests.map((g) => g.cove)).toEqual([first]);
      expect(duckPose(leg, second, leg.wake.length - 1)).toMatchObject(
        coves[second],
      );
      const t = repeat(repeat(leg, rev, 3), 'both', first === 'willow' ? 6 : 5);
      expect(t.guests.map((g) => g.cove)).toEqual([first, second]);
      expect(t.wake.slice(0, leg.wake.length)).toEqual(leg.wake);
      for (const [i, c] of [first, second].entries()) {
        const end = t.wake.length - 1,
          target = alongWake(t.wake, last(t).distance - 43 - i * 31);
        expect(duckPose(t, c, end, true)).toEqual(target);
        const at = t.guests[i]?.at ?? -1;
        expect(at).toBeGreaterThan(0);
        expect(duckPose(t, c, at)).toMatchObject(coves[c]);
        expect(duckPose(t, c, at - 1)).toMatchObject(coves[c]);
      }
    },
  );
});
