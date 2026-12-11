import { describe, it, expect } from 'vitest';
import {
  blank,
  lengthAt,
  stock,
  core,
  thickness,
  clampTurns,
  remaining,
  span,
  loose,
  wound,
  canSeal,
  deltaAngle,
  print,
  type Paper,
} from '../../src/ui/infinity-galaxy/paper-beads/paper';
const p = blank('berry');
describe('Momo winds the original finite printed paper', () => {
  it('winds the increasing neutral circumference at each completed and partial layer', () => {
    let expected = 0;
    for (let n = 0; n < 6; n++) {
      const circumference = 2 * Math.PI * (core + (n + 0.5) * thickness);
      expect(lengthAt(n + 0.37)).toBeCloseTo(
        expected + 0.37 * circumference,
        9,
      );
      expected += circumference;
    }
    expect(stock).toBeCloseTo(expected, 9);
    expect(remaining(16)).toBe(0);
    expect(lengthAt(-2)).toBe(0);
  });
  it('leaves exactly the unused ordered interval, for both whole and partial rotations', () => {
    for (const t of [0, 0.045, 0.67, 2.4, 3, 5.75, 6]) {
      const sample = { ...p, turns: t };
      const used = wound(sample).sort((a, b) => a.start - b.start),
        flat = loose(sample);
      let next = 0;
      for (const panel of [...used, ...flat]) {
        expect(panel.start).toBeCloseTo(next, 6);
        expect(panel.end).toBeGreaterThan(panel.start);
        expect(panel.fill).toBe(print(sample, (panel.start + panel.end) / 2));
        next = panel.end;
      }
      expect(next).toBeCloseTo(stock, 7);
      expect(used.at(-1)?.end ?? 0).toBeCloseTo(lengthAt(t), 7);
    }
  });
  it('matches the live tapered cross section on either side of the winding tangent', () => {
    for (const t of [0.4, 2.34, 4.7]) {
      const sample = { ...p, turns: t };
      const end = wound(sample).find(
        (x) => Math.abs(x.end - lengthAt(t)) < 1e-6,
      );
      const next = loose(sample)[0];
      const [l, r] = span(p, lengthAt(t));
      const coordinates = (s?: string) =>
        (s?.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
      expect(coordinates(end?.path).slice(-4)).toEqual([
        +r.toFixed(3),
        0,
        +l.toFixed(3),
        0,
      ]);
      expect(coordinates(next?.path).slice(0, 4)).toEqual([
        +l.toFixed(3),
        0,
        +r.toFixed(3),
        0,
      ]);
    }
  });
  it('changes the actual axial outline at fixed usage and mirrors the side tip', () => {
    const sloped: Paper = { ...p, shape: 'side', turns: 5.5 };
    const ref = span(sloped, stock);
    expect(ref).toEqual([44, 62]);
    expect(span({ ...sloped, flip: true }, stock)).toEqual([-62, -44]);
    expect(span(p, 0)).toEqual([-62, 62]);
    expect(span(p, stock)[1] - span(p, stock)[0]).toBe(18);
    expect(wound(sloped).map((v) => v.path)).not.toEqual(
      wound({ ...sloped, shape: 'point' }).map((v) => v.path),
    );
  });
  it('prints the selected edge onto the same material before and after transfer', () => {
    const a = { ...p, turns: 3.75 },
      b = { ...a, edge: true };
    for (const fn of [wound, loose]) {
      expect(fn(a).map((v) => v.path)).toEqual(fn(b).map((v) => v.path));
      expect(fn(a).map((v) => v.edge)).not.toEqual(fn(b).map((v) => v.edge));
      expect(fn(a).filter((v) => v.motif).length).toBeGreaterThan(0);
    }
  });
  it('rewinds the same stock without losing the colouring or crossing the end stops', () => {
    for (const t of [0.25, 2.5, 4.25]) {
      const at = { ...p, turns: t },
        later = { ...at, turns: clampTurns(t + 1) };
      expect(wound({ ...later, turns: later.turns - 1 })).toEqual(wound(at));
    }
    expect(clampTurns(-1)).toBe(0);
    expect(clampTurns(0.00002)).toBe(0);
    expect(clampTurns(5.99998)).toBe(6);
    expect(clampTurns(8)).toBe(6);
    expect(canSeal({ ...p, turns: 2.9 })).toBe(false);
    expect(canSeal({ ...p, turns: 3 })).toBe(true);
  });
  it('measures shortest local angle increments continuously in both directions across the seam', () => {
    const degrees = (n: number) => (n * Math.PI) / 180;
    expect(deltaAngle(degrees(170), degrees(-165))).toBeCloseTo(25 / 360);
    expect(deltaAngle(degrees(-165), degrees(170))).toBeCloseTo(-25 / 360);
  });
});
