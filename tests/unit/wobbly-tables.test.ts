import { describe, expect, it } from 'vitest';
import {
  cornerUV,
  corners,
  dishPoint,
  fresh,
  geometry,
  leg,
  press,
  reactions,
  serve,
  shim,
  supports,
  type Picnic,
  type Table,
} from '../../src/ui/infinity-galaxy/wobbly-tables/table';
const near = (x: number, y: number) => expect(x).toBeCloseTo(y, 7);
const vdist = (
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const point = (k: Picnic, t: Table, i: 0 | 1 | 2 | 3, h = 0) => {
  const u = cornerUV(i);
  return geometry(k, t).space(u.x, u.y, h);
};
describe('Uma’s uneven garden stones', () => {
  it('starts on three feet; opposite low corners rock around the two stationary high feet', () => {
    for (const k of ['tea', 'cake'] as const) {
      const base = fresh(),
        s = supports(k, base),
        [low, other] = s.low,
        tip = press(k, base, low);
      expect(s.gap[low]).toBe(k === 'tea' ? 18 : 24);
      expect(s.gap.filter((n) => n === 0)).toHaveLength(3);
      const back = supports(k, tip);
      expect(back.gap[low]).toBe(0);
      expect(back.gap[other]).toBe(s.gap[low]);
      for (const i of corners.filter((i) => i !== low && i !== other))
        near(vdist(point(k, tip, i), point(k, base, i)), 0);
    }
  });
  it('keeps the lengths of its physical timber edges, legs and diagonals throughout a held press', () => {
    for (const k of ['tea', 'cake'] as const) {
      const t = fresh(),
        i = supports(k, t).low[0];
      for (const f of [0.1, 0.35, 0.5, 0.75, 1]) {
        const n = press(k, t, i, f),
          g = geometry(k, n);
        for (const j of corners) {
          const q = cornerUV(j);
          near(g.space(q.x, q.y).z, g.z[j]);
          near(vdist(point(k, n, j, leg), point(k, n, j)), leg);
        }
        near(vdist(point(k, n, 0), point(k, n, 1)), 178);
        near(vdist(point(k, n, 0), point(k, n, 3)), 136);
        near(vdist(point(k, n, 0), point(k, n, 2)), Math.hypot(178, 136));
      }
    }
  });
  it('weights the three actual bearings under a corner load; the airborne foot carries nothing', () => {
    for (const k of ['tea', 'cake'] as const) {
      const t = fresh();
      for (const i of corners) {
        const n = press(k, t, i),
          g = supports(k, n),
          r = reactions(k, n);
        near(
          r.reduce((a, b) => a + b),
          1,
        );
        near(
          r.reduce((a, b, j) => a + b * (j === 0 || j === 3 ? -1 : 1), 0),
          n.load.x,
        );
        near(
          r.reduce((a, b, j) => a + b * (j <= 1 ? -1 : 1), 0),
          n.load.y,
        );
        for (const j of corners) if (g.gap[j] > 0.1) near(r[j], 0);
      }
    }
  });
  it('has several distinct shim solutions and keeps single-foot adjustment reversible', () => {
    for (const k of ['tea', 'cake'] as const) {
      const t = fresh(),
        s = supports(k, t),
        a = s.low[0],
        b = s.low[1],
        d = Math.abs(s.delta);
      const single = shim(k, t, a, d),
        split = shim(k, shim(k, t, a, d / 2), b, d / 2);
      expect(supports(k, single).flat).toBe(true);
      expect(supports(k, split).flat).toBe(true);
      expect(split.shims).not.toEqual(single.shims);
      expect(shim(k, single, a, 0).shims).toEqual(t.shims);
      expect(supports(k, shim(k, t, a, 6)).flat).toBe(false);
    }
  });
  it('allows continuous thickness while held and a forgiving near-fit only when let go', () => {
    const t = fresh();
    near(shim('tea', t, 3, 16.9).shims[3], 16.9);
    near(shim('tea', t, 3, 16.9, true).shims[3], 18);
    near(shim('tea', t, 3, 13, true).shims[3], 13);
    near(shim('tea', t, 3, -8).shims[3], 0);
    near(shim('tea', t, 3, 30).shims[3], 24);
  });
  it('puts a serving on its real tilted tabletop, redistributing supported load to the chosen side', () => {
    for (const k of ['tea', 'cake'] as const) {
      const t = fresh(),
        s = supports(k, t),
        p = { x: 0.53, y: -0.39 };
      expect(serve(k, t, p)).toBe(t);
      const good = shim(k, t, s.low[0], Math.abs(s.delta)),
        g = geometry(k, good),
        where = dishPoint(k, good, g.project(p.x, p.y, leg));
      near(where.x, p.x);
      near(where.y, p.y);
      const n = serve(k, good, where);
      near(n.load.x, p.x * (k === 'tea' ? 0.4 : 0.32));
      const load = reactions(k, n);
      near(load[1] + load[2] - load[0] - load[3], n.load.x);
      near(load[2] + load[3] - load[0] - load[1], n.load.y);
      expect(serve(k, good, { x: 2, y: 0 })).toBe(good);
      expect(shim(k, n, s.low[0], 0).dish).toBeNull();
    }
  });
});
