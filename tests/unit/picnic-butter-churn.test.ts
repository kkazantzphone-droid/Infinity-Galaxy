import { describe, it, expect } from 'vitest';
import {
  beginStroke,
  drain,
  face,
  fresh,
  gold,
  inside,
  minGap,
  quantity,
  radius,
  ready,
  shape,
  squeeze,
  stamp,
  sweep,
} from '../../src/ui/infinity-galaxy/picnic-butter-churn/cream';
const centre = () => sweep(beginStroke(fresh('flower')), { x: 466, y: 210 });
describe('Greta’s churn and wooden pats', () => {
  it('preserves every initial primary and will not strain unjoined fat', () => {
    const t = fresh('fern');
    expect(quantity(t.grains)).toBe(24);
    expect(drain(t)).toBe(t);
    expect(drain(sweep(t, { x: 236, y: 210 })).phase).toBe('churn');
  });
  it('leaves untouched rows literally intact and coalesces only the swept band', () => {
    const a = fresh('flower'),
      b = centre();
    expect(gold(b).map((g) => g.ids)).toEqual([
      [8, 9],
      [10, 11],
      [12, 13],
      [14, 15],
    ]);
    expect(b.grains.filter((g) => g.ids.length === 1)).toEqual(
      a.grains.filter((g) => g.y < 180 || g.y > 235),
    );
    expect(quantity(b.grains)).toBe(24);
  });
  it('retains the liquid- and grain-phase parcels at the drain with true volume scaling', () => {
    const t = drain(centre());
    expect(t.phase).toBe('pat');
    expect(quantity(t.grains)).toBe(8);
    expect(quantity(t.milk)).toBe(16);
    expect(new Set([...t.grains, ...t.milk].flatMap((g) => g.ids)).size).toBe(
      24,
    );
    for (const g of t.grains)
      expect((radius(g) / 4.5) ** 3).toBeCloseTo(g.ids.length);
  });
  it('admits differently sized yields from partial, single and double strokes', () => {
    const a = fresh('flower');
    expect(quantity(gold(sweep(a, { x: 309, y: 210 })))).toBe(4);
    const b = sweep(centre(), { x: 466, y: 160 });
    expect(quantity(gold(sweep(b, { x: 218, y: 160 })))).toBeGreaterThan(8);
  });
  it('makes each wooden face push actual grains and preserves their membership', () => {
    const t = drain(centre()),
      l = squeeze(t, 'left', 331);
    expect(l.touched).toEqual([true, false]);
    expect(shape(l)).toBe(l);
    expect(l.grains.map((g) => g.ids)).toEqual(t.grains.map((g) => g.ids));
    const b = squeeze(l, 'right', 331 + minGap(l));
    expect(ready(b)).toBe(true);
    for (const g of b.grains) {
      expect(g.x).toBeGreaterThan(face('left', b.left, g.y));
      expect(g.x).toBeLessThan(face('right', b.right, g.y));
    }
    expect(shape(b).hull.length).toBeGreaterThan(10);
  });
  it('takes impressions only inside the actual pressed surface and preserves their angle and offset', () => {
    const t = drain(centre()),
      b = shape(squeeze(squeeze(t, 'left', 330), 'right', 330 + minGap(t)));
    expect(inside(b, { x: 0, y: 0 })).toBe(true);
    expect(stamp(b, { x: 230, y: 7 })).toBe(b);
    const s = stamp({ ...b, angle: 30 }, { x: 1, y: 0 });
    expect(s.marks).toEqual([{ x: 1, y: 0, angle: 30 }]);
    expect(s.hull).toBe(b.hull);
  });
});
