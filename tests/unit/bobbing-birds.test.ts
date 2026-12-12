import { describe, expect, it } from 'vitest';
import {
  adjust,
  geometry,
  footHalfWidth,
  isReady,
  newToy,
  relativeAngle,
  turn,
  type Cam,
} from '../../src/ui/infinity-galaxy/bobbing-birds/cams';
describe('Moa’s wooden cam toys', () => {
  it('keeps the fixed axle under the exact tangent of every rotating profile', () => {
    for (const shape of ['round', 'oval'] as const)
      for (const hole of [0, 1, 2])
        for (const phase of [0, 45, 180])
          for (let t = 0; t < 360; t += 13) {
            const cam: Cam = { shape, hole, phase };
            const g = geometry(cam, t),
              r = (g.angle * Math.PI) / 180;
            const x = g.x - g.centreX,
              y = g.y - g.centreY;
            const u = (x * Math.cos(r) + y * Math.sin(r)) / g.a,
              v = (-x * Math.sin(r) + y * Math.cos(r)) / g.b;
            expect(u * u + v * v).toBeCloseTo(1, 8);
            expect(
              (u / g.a) * Math.cos(r) - (v / g.b) * Math.sin(r),
            ).toBeCloseTo(0, 8);
            expect(g.y).toBeLessThan(0);
            expect(Math.abs(g.x)).toBeLessThan(footHalfWidth - 2);
          }
  });
  it('has a motionless central circle, one eccentric rise and two oval rises', () => {
    const cam: Cam = { shape: 'round', hole: 0, phase: 0 };
    for (let i = 0; i < 360; i += 11)
      expect(geometry(cam, i).lift).toBeCloseTo(0, 9);
    expect(geometry({ ...cam, hole: 2 }, 90).lift).toBe(-15);
    expect(geometry({ ...cam, hole: 2 }, 270).lift).toBe(15);
    for (const angle of [90, 270])
      expect(geometry({ ...cam, shape: 'oval' }, angle).lift).toBe(10);
    for (const angle of [0, 180])
      expect(geometry({ ...cam, shape: 'oval' }, angle).lift).toBe(-10);
  });
  it('needs a low peck and a later rise; a new axle hole clears the previous demonstration', () => {
    const weak = turn(newToy('hen'), 360);
    expect(isReady(weak)).toBe(false);
    const hen = adjust(weak, 'head', { hole: 2 });
    expect(turn(hen, 90).rose).toBe(false);
    const landed = turn(hen, 360);
    expect(isReady(landed)).toBe(true);
    expect(adjust(landed, 'head', { hole: 0 }).dipped).toBe(false);
    expect(adjust(landed, 'head', { hole: 2 })).toBe(landed);
  });
  it('requires an actual counter-moving tail, including when rewinding a full turn', () => {
    let toy = adjust(
      adjust(newToy('woodpecker'), 'head', { hole: 2 }),
      'tail',
      { hole: 2 },
    );
    expect(isReady(turn(toy, 360))).toBe(false);
    toy = adjust(toy, 'tail', { phase: 180 });
    expect(isReady(turn(turn(toy, -360), -360))).toBe(true);
    expect(relativeAngle(355, 5)).toBe(10);
    expect(relativeAngle(4, 351)).toBe(-13);
  });
});
