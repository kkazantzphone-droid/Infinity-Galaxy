import { describe, it, expect } from 'vitest';
import {
  cups,
  shape,
  ready,
  shoot,
  frame,
  spring,
  surface,
  TOP,
  TENSION,
  fabric,
} from '../../src/ui/infinity-galaxy/trampoline-garden/bounce';
describe('a stretched bed and two real hammock landings', () => {
  it('adds stored energy according to the actual stretched segments and launches towards the centre', () => {
    expect(spring(ready()).energy).toBe(0);
    for (const x of [210, 220, 270, 330]) {
      const a = spring(shape(x, 76)),
        b = spring(shape(x, 88));
      expect(a.energy).toBeCloseTo((a.a + a.b - 220) * TENSION);
      expect(a.vx * a.vx + a.vy * a.vy).toBeCloseTo(2 * a.energy);
      expect(b.energy).toBeGreaterThan(a.energy);
      expect(Math.sign(a.vx)).toBe(Math.sign(270 - x));
    }
  });
  it('two different takeoffs land on each curved seat on the way down', () => {
    for (const n of [0, 1] as const) {
      for (const [x, d] of [
        [n ? 330 : 210, 80],
        [n ? 320 : 220, 89],
      ] as const) {
        const f = shoot(shape(x, d), cups[n]);
        expect(f.kind).toBe('flower');
        expect(f.land.y).toBeCloseTo(surface(cups[n], f.land.x));
        expect(f.vy + 500 * f.finish).toBeGreaterThan(0);
        expect(frame(f, f.duration).x).toBeCloseTo(f.land.x);
      }
    }
  });
  it('returns shallow centre bounces to the bed and catches an overshoot on a cushion', () => {
    expect(shoot(shape(270, 16), cups[0]).kind).toBe('mat');
    expect(shoot(shape(210, 89), cups[0]).kind).toBe('cushion');
  });
  it('keeps the feet on the recovering bed and joins the free flight continuously', () => {
    const f = shoot(shape(210, 80), cups[0]),
      s = frame(f, f.kick * 0.6);
    expect(fabric(s.x, s)).toBeCloseTo(s.y);
    expect(fabric(160, s)).toBe(TOP);
    expect(frame(f, f.kick).y).toBeCloseTo(TOP);
    expect(frame(f, f.kick - 0.000001).x).toBeCloseTo(
      frame(f, f.kick + 0.000001).x,
      3,
    );
  });
});
