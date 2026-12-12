import { describe, expect, it } from 'vitest';
import {
  clearance,
  fit,
  make,
  pose,
  position,
  response,
  rotate,
  testSpin,
  nutHub,
  turnAtFinger,
  thread,
  type Stage,
} from '../../src/ui/infinity-galaxy/toy-wheel-workshop/axle';
describe('a threaded wing nut sets axial wheel clearance', () => {
  it.each([0, 1] as Stage[])(
    'keeps the original marked wing under a moving fingertip on screw %s',
    (stage) => {
      const w = fit(make(stage)),
        first = nutHub(w),
        scale = 0.54,
        sign = thread(stage).sign;
      const start = { x: first.x + scale * 47, y: first.y - 16 };
      let held = 0;
      const path = [
        ...Array.from({ length: 28 }, (_, i) => -i - 1),
        ...Array.from({ length: 138 }, (_, i) => i - 27),
      ];
      for (const i of path) {
        const expected = (sign * i) / 60,
          actual = rotate(w, expected),
          c = nutHub(actual),
          a = 2 * Math.PI * expected;
        const point = {
          x: c.x + scale * (47 * Math.cos(a) + 16 * Math.sin(a)),
          y: c.y + 47 * Math.sin(a) - 16 * Math.cos(a),
        };
        held = turnAtFinger(w, held, start, point, scale);
        expect(held).toBeCloseTo(expected, 5);
        expect(rotate(w, held).turns).toBeCloseTo(actual.turns, 5);
      }
    },
  );
  it.each([0, 1] as Stage[])('keeps pitch and handedness on axle %s', (s) => {
    const loose = make(s),
      mounted = fit(loose),
      t = thread(s);
    expect(rotate(loose, 0.5)).toBe(loose);
    expect(response(mounted)).toBe('loose');
    expect(rotate(mounted, -t.sign)).toBe(mounted);
    const wound = rotate(mounted, t.sign);
    expect(position(mounted) - position(wound)).toBeCloseTo(t.pitch);
    expect(rotate(wound, -t.sign)).toEqual(mounted);
  });
  it.each([0, 1] as Stage[])(
    'a washer changes the clearance and the same direction of spin stays continuous',
    (s) => {
      const t = thread(s);
      for (const v of ['thin', 'thick'] as const) {
        const w = fit({ ...make(s), washer: v }),
          turns = (clearance(w) - 2.4) / t.pitch,
          good = rotate(w, turns * t.sign);
        expect(response(good)).toBe('free');
        const trial = testSpin(good, 23, -1.2);
        expect(pose(trial, 0).angle).toBe(23);
        expect(pose(trial, 0.3).angle).toBeGreaterThan(pose(trial, 0.8).angle);
        expect(pose(trial, 1).travel).toBe(0);
        const clamped = rotate(good, t.sign * 9);
        expect(response(clamped)).toBe('tight');
        expect(pose(testSpin(clamped, 23, 1), 1).angle).toBe(23);
        expect(clearance(clamped)).toBeCloseTo(-1.4);
      }
    },
  );
  it('an unengaged wheel slips off while a threaded but roomy nut catches it', () => {
    const loose = fit(make(0)),
      caught = rotate(loose, 1.3);
    expect(pose(testSpin(loose, 0, 1), 1).dropped).toBeGreaterThan(30);
    expect(response(caught)).toBe('rattle');
    const trial = testSpin(caught, 0, 1);
    expect(pose(trial, 0.15).travel).toBeGreaterThan(0);
    expect(pose(trial, 1).dropped).toBe(0);
  });
});
