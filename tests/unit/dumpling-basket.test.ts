import { describe, expect, it } from 'vitest';
import {
  automaticSpot,
  edgeAt,
  fold,
  fresh,
  halfPinch,
  holes,
  nearestOpen,
  pinch,
  ready,
  rim,
  tuck,
  wrapper,
  type Parcel,
  type Stage,
} from '../../src/ui/infinity-galaxy/dumpling-basket/seams';
describe('Mei folds and seals a circle around her actual fillings', () => {
  it('needs a clear lip, enough space and both fillings for the larger guest', () => {
    let p = fresh(1);
    const original = p;
    expect(fold(p)).toBe(p);
    expect(tuck(p, 'pea', { x: 0, y: 0 })).toBe(p);
    p = tuck(p, 'pea', automaticSpot(p, 'pea'));
    expect(fold(p)).toBe(p);
    expect(tuck(p, 'carrot', automaticSpot(p, 'pea'))).toBe(p);
    p = tuck(p, 'carrot', automaticSpot(p, 'carrot'));
    expect(p.portions.map((o) => o.kind)).toEqual(['pea', 'carrot']);
    expect(original.portions).toEqual([]);
    const closed = fold(p);
    expect(tuck(closed, 'mushroom', automaticSpot(closed, 'mushroom'))).toBe(
      closed,
    );
  });
  it.each([0, 1] as Stage[])(
    'keeps the pinch positions and closes all real gaps on wrapper %s',
    (s) => {
      let p = fresh(s);
      p = tuck(p, 'mushroom', automaticSpot(p, 'mushroom'));
      if (s) p = tuck(p, 'pea', automaticSpot(p, 'pea'));
      p = fold(p);
      const first = pinch(p, 0.27);
      expect(pinch(first, 0.27)).toBe(first);
      expect(holes(first)).toHaveLength(2);
      let w: Parcel = first;
      for (let i = 0; i < 12 && !ready(w); i++) {
        const next = nearestOpen(w);
        expect(next).not.toBeNull();
        if (next === null) throw Error('Expected an open seam');
        w = pinch(w, next);
      }
      expect(ready(w)).toBe(true);
      expect(w.pinches[0]).toBe(0.27);
      expect(w.portions).toBe(p.portions);
      for (let n = 0.051; n < 0.95; n += 0.001)
        expect(
          w.pinches.some((q) => Math.abs(q - n) <= halfPinch(s) + 0.0001),
        ).toBe(true);
    },
  );
  it('rotates a real flap and physically joins the two edges where the child pinched', () => {
    const p = fresh(0),
      { x, y, ry } = wrapper(0);
    expect(rim(p, 0.5, 0)).toStrictEqual({ x, y: y + ry });
    expect(rim(p, 0.5, 0.5).y).toBeLessThan(y);
    const loose = rim(p, 0.5, 1),
      sealed = pinch(fold(tuck(p, 'pea', automaticSpot(p, 'pea'))), 0.5);
    expect(rim(sealed, 0.5, 1).y).toBe(y - ry);
    expect(loose.y - rim(sealed, 0.5, 1).y).toBeGreaterThan(10);
    for (const q of [0.14, 0.43, 0.83]) {
      const pt = rim(sealed, q, 1);
      const w = wrapper(0);
      expect(
        edgeAt(0, { x: pt.x, y: w.y - w.ry * Math.sin(q * Math.PI) }),
      ).toBeCloseTo(q, 6);
    }
  });
});
