import { describe, expect, it } from 'vitest';
import {
  fresh,
  light,
  refract,
  setGlass,
} from '../../src/ui/infinity-galaxy/rainbow-lanterns/optics';
describe('Marit traces the light through the glass faces', () => {
  it('preserves the tangential optical component and reflects above the internal critical angle', () => {
    const d = { x: Math.cos(0.42), y: Math.sin(0.42) },
      e = { x: 0, y: 1 };
    const inside = refract(d, e, 1, 1.61);
    expect(inside.reflected).toBe(false);
    expect(inside.d.y * 1.61).toBeCloseTo(d.y, 10);
    expect(refract(inside.d, e, 1.61, 1).d.x).toBeCloseTo(d.x, 10);
    const grazing = { x: 0.5, y: Math.sqrt(0.75) },
      back = refract(grazing, e, 1.61, 1);
    expect(back.reflected).toBe(true);
    expect(back.d.x).toBeCloseTo(-0.5);
    expect(back.d.y).toBeCloseTo(grazing.y);
  });
  it('passes white below the parked glass and fans the six colours across a movable butterfly window', () => {
    const parked = fresh('butterfly'),
      miss = light(parked);
    expect(miss.optical).toBe(false);
    expect(miss.spread).toBe(0);
    let placed = setGlass(parked, 'first', { y: 111, tilt: 9 });
    const fan = light(placed);
    expect(fan.rays.map((r) => r.faces)).toEqual(Array(6).fill([2]));
    expect(fan.spread).toBeGreaterThan(24);
    expect(fan.rays.map((r) => r.land)).toEqual(
      fan.rays.map((r) => r.land).sort((a, b) => (a ?? 0) - (b ?? 0)),
    );
    expect(fan.ready).toBe(false);
    placed = { ...placed, window: fan.centre };
    expect(light(placed).ready).toBe(true);
  });
  it('returns all six incoming directions to parallel at two matched prisms and brings them to one focus', () => {
    for (const a of [-3, 0, 9, 15]) {
      let s = setGlass(fresh('moth'), 'first', { tilt: a });
      s = setGlass(s, 'second', { tilt: 180 + a });
      s = { ...s, window: 174 };
      const l = light(s);
      expect(l.optical).toBe(true);
      expect(l.spread).toBeLessThan(1e-8);
      expect(l.ready).toBe(true);
      for (const r of l.rays) {
        const beforeLens = r.points.at(-3),
          lens = r.points.at(-2);
        expect(Math.abs((lens?.y ?? 0) - (beforeLens?.y ?? 0))).toBeLessThan(
          1e-8,
        );
        expect(r.lens).toBe(true);
      }
    }
    const skew = setGlass(fresh('moth'), 'second', { tilt: 201 });
    expect(light({ ...skew, window: 176 }).ready).toBe(false);
  });
});
