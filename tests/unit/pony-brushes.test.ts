import { describe, it, expect } from 'vitest';
import {
  begin,
  brushTo,
  easyBrush,
  fibre,
  flowerAt,
  fresh,
  line,
  nearYarn,
  nextLoose,
  rootAt,
  smooth,
  tip,
} from '../../src/ui/infinity-galaxy/pony-brushes/yarn';
describe('real wool from root to tip', () => {
  it('starts and ends the drawn yarn at its own sewn root and free end', () => {
    for (const p of ['cream', 'cocoa'] as const) {
      const m = fresh(p);
      m.locks.forEach((l, i) => {
        const a = fibre(p, i, l);
        expect(a[0]).toEqual(rootAt(p, i));
        expect(a.at(-1)?.x).toBeCloseTo(tip(m, i).x, 7);
        expect(a.at(-1)?.y).toBeCloseTo(tip(m, i).y, 7);
        expect(new Set(a.map((v) => v.y)).size).toBeGreaterThan(30);
      });
    }
  });
  it('deforms continuously, leaves a held original intact and misses distant fibres', () => {
    const m = fresh('cream'),
      p = tip(m, 0),
      s = begin(m, p),
      mid = brushTo(s, { x: p.x - 16, y: p.y + 17 }),
      end = brushTo(mid, { x: p.x - 40, y: p.y + 43 });
    expect(mid.mane.locks[0]?.tangle).toBeLessThan(m.locks[0]?.tangle ?? 0);
    expect(end.mane.locks[0]?.tangle).toBeLessThan(
      mid.mane.locks[0]?.tangle ?? 0,
    );
    expect(end.mane.locks[4]).toEqual(m.locks[4]);
    expect(end.before).toEqual(fresh('cream'));
    expect(nearYarn(m, { x: 40, y: 40 })).toBe(false);
  });
  it('distinguishes brushing a knot backwards from a clean stroke starting at the ends', () => {
    const m = fresh('cream'),
      p = rootAt('cream', 2);
    const bad = brushTo(begin(m, p), { x: p.x + 4, y: p.y - 20 });
    expect(bad.wrong).toBe(true);
    expect(bad.mane.locks[2]?.tangle).toBeGreaterThan(m.locks[2]?.tangle ?? 0);
    expect(easyBrush(m, 2, -1).mane.locks[2]?.tangle).toBe(0);
  });
  it('treats a slow and fast path through the same points alike', () => {
    const m = fresh('cocoa'),
      p = tip(m, 0);
    const a = easyBrush(m, 0, 1);
    let b = begin(m, p);
    for (let n = 1; n <= 12; n++)
      b = brushTo(b, { x: p.x + (n * 38) / 12, y: p.y + (n * 49) / 12 });
    expect(a.mane.locks[0]?.lean).toBeCloseTo(b.mane.locks[0]?.lean ?? 0, 7);
    expect(a.mane.locks[0]?.tangle).toBe(b.mane.locks[0]?.tangle);
  });
  it('can comb both directions without knotting the other completed ends again', () => {
    for (const p of ['cream', 'cocoa'] as const) {
      for (const side of [-1, 1] as const) {
        let m = fresh(p),
          i = 0,
          n = 0;
        while (!smooth(m) && n++ < 8) {
          m = easyBrush(m, i, side).mane;
          i = nextLoose(m, i);
        }
        expect(smooth(m)).toBe(true);
        expect(n).toBeLessThanOrEqual(5);
        expect((m.locks[2]?.lean ?? 0) * side).toBeGreaterThan(0);
      }
    }
  });
  it('keeps individual swept contours and places the clip on the real crest', () => {
    const a = easyBrush(fresh('cream'), 1, -1).mane,
      b = easyBrush(fresh('cream'), 1, 1).mane;
    const al = a.locks[1],
      bl = b.locks[1];
    if (!al || !bl) throw new Error('Missing strand');
    expect(line(fibre(a.pony, 1, al))).not.toBe(line(fibre(b.pony, 1, bl)));
    expect(flowerAt(a)).toEqual({
      x: rootAt('cream', 4).x + 2,
      y: rootAt('cream', 4).y + 3,
    });
  });
});
