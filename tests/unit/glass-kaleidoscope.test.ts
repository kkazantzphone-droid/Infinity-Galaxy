import { describe, it, expect } from 'vitest';
import {
  collar,
  dimensions,
  fit,
  fresh,
  hang,
  move,
  pieces,
  reflect,
  seam,
  sizeAngle,
  tilt,
  tint,
  tip,
  unreflect,
  type Face,
  type Sectors,
} from '../../src/ui/infinity-galaxy/glass-kaleidoscope/glass';
describe('Inez’s two edge mirrors', () => {
  it('reflects adjacent wedges across their shared edge and keeps alternating handedness', () => {
    for (const n of [6, 8] as Sectors[]) {
      const a = sizeAngle(n),
        edge = { x: 42 * Math.cos(a / 2), y: 42 * Math.sin(a / 2) };
      const across = reflect(edge, 1, n);
      expect(across.x).toBeCloseTo(edge.x);
      expect(across.y).toBeCloseTo(edge.y);
      for (let k = 0; k < n; k++) {
        const u = reflect({ x: 1, y: 0 }, k, n),
          v = reflect({ x: 0, y: 1 }, k, n);
        expect(u.x * v.y - u.y * v.x).toBeCloseTo(k % 2 ? -1 : 1);
        const painted = reflect({ x: 39, y: -6 }, k, n),
          original = unreflect(painted, k, n);
        expect(original.x).toBeCloseTo(39);
        expect(original.y).toBeCloseTo(-6);
      }
    }
  });
  it('measures the visible distance between the real painted tip and its neighbour', () => {
    for (const face of [0, 1] as Face[])
      for (const n of [6, 8] as Sectors[]) {
        let s = fresh(face);
        if (s.pattern.sectors !== n) s = collar(s);
        for (const y of [-150, -7, 4, 150]) {
          const sample = move(s, 0, { x: 46, y }),
            d = seam(sample.pattern);
          expect(d.gap).toBeCloseTo(
            Math.hypot(d.tip.x - d.twin.x, d.tip.y - d.twin.y),
          );
          expect(d.joined).toBe(d.gap <= 1.7);
        }
      }
  });
  it('keeps tips inside the real wedge through a collar or glass rotation', () => {
    for (const face of [0, 1] as Face[])
      for (const i of pieces) {
        let s = fresh(face);
        for (let k = 0; k < 16; k++) {
          s = tilt(s, i, 1);
          s = collar(s);
          const g = fit(
            { ...s.pattern.glass[i], x: 45, y: k % 2 ? 999 : -999 },
            i,
            s.pattern.sectors,
          );
          const end = tip(g, i),
            limit = end.x * Math.tan(sizeAngle(s.pattern.sectors) / 2);
          expect(Math.abs(end.y)).toBeLessThanOrEqual(limit + 1e-8);
          expect(dimensions(g, i).w).toBeGreaterThan(dimensions(g, i).h);
        }
      }
  });
  it('lets a gap reopen and hangs two exact personal rosettes with independent accent positions', () => {
    let s = fresh();
    expect(hang(s).kept).toHaveLength(0);
    s = move(s, 0, { x: 51, y: -150 });
    expect(seam(s.pattern).joined).toBe(true);
    const apart = move(s, 0, { x: 51, y: 2 });
    expect(hang(apart).hint).toBe('gap');
    s = tint(move(s, 1, { x: 30, y: 2 }));
    const first = s.pattern;
    s = hang(s);
    s = collar(s);
    s = move(s, 1, { x: 36, y: -4 });
    s = move(s, 0, { x: 48, y: 150 });
    const second = s.pattern;
    s = hang(s);
    expect(s.kept).toEqual([first, second]);
    expect(s.kept[0]?.glass[0]).not.toBe(first.glass[0]);
  });
});
