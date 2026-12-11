import { describe, it, expect } from 'vitest';
import {
  begin,
  bend,
  carts,
  fold,
  frame,
  keep,
  length,
  lift,
  move,
  panel,
  section,
  stiffness,
  top,
  type Folds,
  type Scene,
} from '../../src/ui/infinity-galaxy/paper-bridges/paper';
describe('Jia’s folded paper beams and two carts', () => {
  it('the six panels keep their true lengths while the profile narrows, gains depth and gets stiffer', () => {
    const flat = section([0, 0, 0]),
      angles: Folds = [14, 38, 53],
      creased = section(angles);
    expect(flat[6]?.x).toBe(30);
    expect(creased[6]?.x).toBeLessThan(30);
    for (let i = 1; i < creased.length; i++) {
      const a = creased[i - 1],
        b = creased[i];
      if (!a || !b) throw Error('Missing paper panel');
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(panel, 8);
    }
    expect(creased[5]?.y).toBeCloseTo(10 * Math.sin((53 * Math.PI) / 180), 8);
    expect(stiffness([0, 0, 0])).toBeCloseTo(1);
    expect(stiffness(angles)).toBeGreaterThan(6);
  });
  it('a centered point load has its deepest bend at the middle, both supports stay at their own height', () => {
    expect(bend(0.5, 0.5)).toBe(1);
    expect(bend(0.25, 0.5)).toBeCloseTo(bend(0.75, 0.5));
    for (const a of [0.2, 0.45, 0.6, 0.85]) {
      expect(bend(0, a)).toBe(0);
      expect(bend(1, a)).toBe(0);
      expect(bend(0.25, a)).toBeCloseTo(bend(0.75, 1 - a), 8);
    }
  });
  it('both axles follow the loaded paper at a fixed distance for different cargo, folds and positions', () => {
    for (const scene of [0, 1] as Scene[])
      for (const folds of [
        [0, 0, 0],
        [12, 37, 4],
      ] as Folds[])
        for (const t of [0.15, 0.31, 0.52, 0.79]) {
          const f = frame(scene, folds, t),
            spec = carts[scene];
          expect(
            Math.hypot(f.back.x - f.front.x, f.back.y - f.front.y),
          ).toBeCloseTo((spec.front - spec.back) * spec.scale, 2);
          expect(f.back.y).toBeCloseTo(top + f.at(f.axle[0]), 8);
          expect(f.front.y).toBeCloseTo(top + f.at(f.axle[1]), 8);
          expect((f.axle[1] - f.axle[0]) * length(scene)).toBeCloseTo(
            f.front.x - f.back.x,
            7,
          );
          expect(f.at(0)).toBe(0);
          expect(f.at(1)).toBe(0);
        }
  });
  it('a flat bridge touches the water under either load; one shallow groove carries the berries but the flowers need more stiffness', () => {
    for (const s of [0, 1] as Scene[]) {
      const bare = move(begin(s), 1);
      expect(bare.phase).toBe('wet');
      expect(bare.progress).toBeLessThan(0.5);
      expect(frame(s, bare.folds, bare.progress).clearance).toBeLessThanOrEqual(
        0,
      );
      expect(keep(bare)).toBe(bare);
    }
    expect(move(fold(begin(), 1, 16), 1).phase).toBe('across');
    expect(move(fold(begin(1), 1, 16), 1).phase).toBe('wet');
    expect(move(fold(begin(1), 1, 32), 1).phase).toBe('across');
  });
  it('the child can move back on the actual deck; lifting relieves the load and preserves the personal fold', () => {
    const s = fold(begin(), 0, 33),
      ahead = move(s, 0.62),
      back = move(ahead, 0.19),
      off = lift(back);
    expect(back.marks.at(-1)).toBeCloseTo(0.19);
    expect(back.marks).toContain(0.62);
    expect(off.folds).toEqual([33, 0, 0]);
    expect(off.progress).toBe(0);
    expect(frame(0, off.folds, 0).at(0.5)).toBe(0);
  });
  it('keeps both exact paper profiles, their printed patterns and both carts’ sampled trips', () => {
    const a = move({ ...fold(begin(), 2, 31), pattern: 1 }, 1),
      other = keep(a),
      b = move({ ...fold(other, 0, 42), pattern: 0 }, 1),
      end = keep(b);
    expect(end.phase).toBe('garden');
    expect(end.kept.map((c) => c.folds)).toEqual([
      [0, 0, 31],
      [42, 0, 0],
    ]);
    expect(end.kept.map((c) => c.pattern)).toEqual([1, 0]);
    expect(end.kept[0]?.marks).toEqual(a.marks);
    expect(end.kept[1]?.marks).toEqual(b.marks);
    expect(begin().kept).toEqual([]);
  });
});
