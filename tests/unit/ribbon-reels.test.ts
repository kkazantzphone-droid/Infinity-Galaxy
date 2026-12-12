import { describe, expect, it } from 'vitest';
import {
  aim,
  baseLength,
  critical,
  fresh,
  geometry,
  lineAt,
  parked,
  reels,
  torque,
  trackY,
  tug,
} from '../../src/ui/infinity-galaxy/ribbon-reels/mechanics';
describe('a ribbon unwinding beneath a rolling reel', () => {
  for (const stage of [0, 1] as const) {
    it(
      'keeps the handle on the true hub tangent for every hand height ' + stage,
      () => {
        const p = fresh(stage),
          spec = reels[stage];
        for (const phi of [12, 25, critical(stage), 76, 85]) {
          const g = geometry(stage, p, phi),
            r = { x: g.pin.x - g.centre.x, y: g.pin.y - g.centre.y };
          expect(Math.hypot(r.x, r.y)).toBeCloseTo(spec.hub);
          expect(r.x * g.u.x + r.y * g.u.y).toBeCloseTo(0);
          expect(lineAt(stage, p, g.hand).angle).toBeCloseTo(phi);
          expect(
            aim(stage, p, geometry(stage, p, phi, baseLength + 30).hand)
              .stretch,
          ).toBeCloseTo(30);
          const actual = (g.pin.x - p.x) * g.u.y - (g.pin.y - trackY) * g.u.x;
          expect(torque(stage, phi, 1)).toBeCloseTo(actual);
        }
      },
    );
    it(
      'rolls either way with a rightwards pull and leaves a through-foot pull at rest ' +
        stage,
      () => {
        const p = fresh(stage);
        for (const [a, sign] of [
          [20, 1],
          [critical(stage), 0],
          [82, -1],
        ] as const) {
          const frames = tug(stage, p, a, 35),
            end = frames.at(-1);
          if (!end) throw new Error('Empty tug');
          expect(frames[0]?.reel).toEqual(p);
          if (!sign) expect(end.reel.x).toBeCloseTo(p.x, 9);
          else expect((end.reel.x - p.x) * sign).toBeGreaterThan(10);
          for (const step of frames) {
            expect(step.reel.spin * reels[stage].radius).toBeCloseTo(
              step.reel.x - p.x,
              9,
            );
            const g = geometry(stage, step.reel, step.angle, step.length);
            expect(g.hand.x).toBeCloseTo(step.hand.x);
            expect(g.hand.y).toBeCloseTo(step.hand.y);
          }
        }
      },
    );
    it(
      'rolls continuously with the held hand and allows two real basket positions ' +
        stage,
      () => {
        const p = fresh(stage),
          phi = stage ? 82 : 20;
        const play = (strength: number, count: number) => {
          let r = p;
          for (let i = 0; i < count; i++) {
            const f = tug(stage, r, phi, strength),
              held = f[14],
              last = f.at(-1);
            if (!held || !last) throw new Error('Missing tug frames');
            expect(Math.abs(held.reel.x - r.x)).toBeGreaterThan(0.1);
            expect(Math.abs(last.reel.x - held.reel.x)).toBeGreaterThan(1);
            r = last.reel;
          }
          return r;
        };
        const big = play(61, 1),
          two = play(27, 2);
        expect(parked(stage, big)).toBe(true);
        expect(parked(stage, two)).toBe(true);
        expect(big.x).not.toBeCloseTo(two.x, 2);
      },
    );
  }
});
