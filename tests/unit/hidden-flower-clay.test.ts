import { describe, expect, it } from 'vitest';
import {
  BOTTOM,
  coreAt,
  depthKnob,
  mouthX,
  rodScale,
  wholeRod,
  TOP,
  TAPER,
  area,
  clearCut,
  cutter,
  fresh,
  plane,
  pull,
  ray,
  section,
  setCore,
  setPlane,
  withdraw,
  zAt,
  type Log,
} from '../../src/ui/infinity-galaxy/hidden-flower-clay/clay';
describe('Junia’s tapered rods and cotton loop', () => {
  it('shows the same four broad or tapered cores as the depth plane intersects', () => {
    const l = fresh('ladybird');
    expect(clearCut(l)).toBe(true);
    const c = coreAt(l, 1);
    const p = section(l, c);
    const scale = (c.length - l.depth) / TAPER;
    expect(area(p)).toBeCloseTo(Math.PI * c.a * c.b * scale * scale, 0);
    const deep = setPlane(l, 110, 0);
    expect(clearCut(deep)).toBe(false);
    expect(deep.cores.flatMap((v) => section(deep, v))).toEqual([]);
  });
  it('obeys every intersection of a tilted plane with the actual tapered ellipse', () => {
    const l = setPlane(fresh('daisy'), 65, 0.38);
    for (const c of l.cores) {
      const p = section(l, c);
      for (const [i, vertex] of p.entries()) {
        const x = vertex.x / Math.hypot(1, l.tilt),
          y = vertex.y;
        const u = (x - c.x) * Math.cos(c.angle) + (y - c.y) * Math.sin(c.angle),
          v = -(x - c.x) * Math.sin(c.angle) + (y - c.y) * Math.cos(c.angle);
        const r = Math.hypot(u / c.a, v / c.b);
        expect(r).toBeCloseTo(Math.min(1, (c.length - zAt(l, x)) / TAPER), 8);
        const raw = ray(c, (i * Math.PI) / 32);
        expect(x - c.x).toBeCloseTo(raw.x * r, 8);
      }
    }
  });
  it('keeps an incomplete pull joined and its plane fixed; withdrawal frees it', () => {
    const l = fresh('ladybird'),
      half = pull(l, -5);
    expect(half.phase).toBe('cut');
    expect(cutter(half).y - cutter(l).y).toBeCloseTo(1.38 * 45);
    expect(setPlane(half, 91, 0.31)).toBe(half);
    expect(pull(half, BOTTOM - 0.01).phase).toBe('cut');
    expect(pull(half, BOTTOM).phase).toBe('slice');
    expect(withdraw(half).progress).toBe(TOP);
    expect(cutter(l)).toEqual(plane(l, 52, TOP));
  });
  it('moving, recolouring and extending one rod changes only its own cut', () => {
    const l: Log = { ...fresh('ladybird'), phase: 'rods' };
    const a = setCore(l, { x: -21, y: -18, ink: '#123456', length: 94 });
    expect(a.cores[0]).toMatchObject({
      x: -21,
      y: -18,
      ink: '#123456',
      length: 94,
    });
    expect(a.cores.slice(1)).toEqual(l.cores.slice(1));
    const d = { ...a, depth: 88 };
    expect(section(d, coreAt(d, 0))).toHaveLength(64);
    expect(section({ ...l, depth: 88 }, coreAt(l, 0))).toEqual([]);
  });
  it('stops at the skin or another core and preserves separation', () => {
    const l: Log = { ...fresh('ladybird'), phase: 'rods' };
    const a = setCore(l, { x: -120, y: -12 }),
      c = coreAt(a, 0);
    expect(Math.hypot(c.x, c.y) + c.a).toBeLessThanOrEqual(41);
    expect(c.x).toBeLessThan(-17);
    const b = setCore(l, { x: 34, y: -12 });
    expect(coreAt(b, 0).x).toBeLessThan(coreAt(b, 1).x);
    expect(b.cores[2]).toBe(l.cores[2]);
  });
  it('transfers exactly the grabbed rod length from outside to inside the fixed mouth', () => {
    const l: Log = { ...fresh('daisy'), phase: 'rods' };
    for (const length of [42, 68, 101, 128]) {
      const core = coreAt(setCore(l, { length })),
        knob = depthKnob(core),
        tip = mouthX + rodScale * length;
      expect(tip - knob.x).toBeCloseTo(wholeRod * rodScale, 10);
      expect((mouthX - knob.x) / rodScale).toBeCloseTo(wholeRod - length, 10);
    }
  });
  it('reverse tilt foreshortens opposite rods on the same real cut', () => {
    const l = fresh('ladybird'),
      a = setPlane(l, 68, 0.4),
      b = setPlane(l, 68, -0.4);
    expect(area(section(a, coreAt(a, 0)))).toBeGreaterThan(
      area(section(b, coreAt(b, 0))),
    );
    expect(area(section(a, coreAt(a, 1)))).toBeLessThan(
      area(section(b, coreAt(b, 1))),
    );
  });
});
