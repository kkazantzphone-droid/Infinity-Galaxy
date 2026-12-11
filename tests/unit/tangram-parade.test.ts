import { describe, expect, it } from 'vitest';
import {
  ids,
  localShape,
  unit,
  targets,
  polygon,
  overlap,
  fresh,
  drop,
  complete,
  restoreToRack,
  bounded,
  type Point,
} from '../../src/ui/infinity-galaxy/tangram-parade/tiles';
function area(ps: Point[]) {
  return Math.abs(
    ps.reduce((n, p, i) => {
      const q = ps[(i + 1) % ps.length];
      return q ? n + p.x * q.y - q.x * p.y : n;
    }, 0) / 2,
  );
}
describe('Farah’s rigid tangram', () => {
  it('uses the seven original area ratios with equal long and short triangles', () => {
    expect(
      ids.map((id) => Math.round((area(localShape(id)) / unit ** 2) * 2)),
    ).toEqual([4, 4, 2, 1, 1, 2, 2]);
  });
  it.each(['duck', 'boat'] as const)(
    'covers the entire %s with seven disjoint real wooden pieces',
    (f) => {
      const start = fresh(f);
      expect(ids.filter((id) => !start[id].slot)).toEqual([
        'a',
        'small',
        'slant',
      ]);
      const ps = ids.map((id) => polygon(id, targets[f][id]));
      for (let i = 0; i < ps.length; i++)
        for (let j = i + 1; j < ps.length; j++)
          expect(overlap(ps[i] ?? [], ps[j] ?? [])).toBe(false);
      expect(ps.reduce((n, p) => n + area(p), 0)).toBeCloseTo(8 * unit ** 2);
      let t = start;
      for (const id of ['a', 'small', 'slant'] as const)
        t = drop(f, t, id, targets[f][id]).tiles;
      expect(complete(t)).toBe(true);
    },
  );
  it('does not fit a reversed slanted piece and preserves neighbours on a collision', () => {
    const t = fresh('boat'),
      aim = targets.boat.slant,
      wrong = drop('boat', t, 'slant', { ...aim, flip: !aim.flip });
    expect(wrong.result).toBe('flip');
    expect(wrong.tiles.slant.slot).toBeNull();
    const bump = drop('boat', t, 'small', {
      ...t.small,
      x: t.square.x,
      y: t.square.y,
    });
    expect(bump.result).toBe('blocked');
    expect(bump.tiles).toBe(t);
  });
  it('snaps a near centre and angle to exact corners, and allows a different equal triangle to take that place', () => {
    let t = restoreToRack(fresh('duck'), 'b');
    expect(t.b.slot).toBeNull();
    const g = targets.duck.b;
    const put = drop('duck', t, 'a', {
      ...g,
      x: g.x + 13,
      y: g.y - 9,
      angle: g.angle + 15,
    });
    expect(put.result).toBe('seat');
    expect(put.tiles.a.slot).toBe('b');
    expect(polygon('a', put.tiles.a)).toEqual(polygon('b', g));
    t = drop('duck', put.tiles, 'b', targets.duck.a).tiles;
    expect(t.b.slot).toBe('a');
  });
  it('preserves alternative in-plane orientations of a square and half-turned parallelogram', () => {
    const t = fresh('duck'),
      sq = drop('duck', t, 'square', { ...t.square, angle: 90 });
    expect(sq.tiles.square.angle).toBe(90);
    expect(sq.tiles.square.slot).toBe('square');
    const p = targets.duck.slant,
      slant = drop('duck', sq.tiles, 'slant', { ...p, angle: p.angle + 180 });
    expect(slant.tiles.slant.angle).toBe(180);
    expect(slant.tiles.slant.flip).toBe(p.flip);
  });
  it('keeps the whole wood on the table during a free rotated drag', () => {
    const s = bounded('slant', { x: 998, y: -900, angle: 37, flip: true }),
      points = polygon('slant', s);
    expect(Math.max(...points.map((p) => p.x))).toBeCloseTo(595);
    expect(Math.min(...points.map((p) => p.y))).toBeCloseTo(6);
    expect(area(points)).toBeCloseTo(unit ** 2);
  });
});
