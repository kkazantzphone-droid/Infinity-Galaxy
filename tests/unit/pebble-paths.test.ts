import { describe, it, expect } from 'vitest';
import {
  aim,
  CAP,
  COUNT,
  centre,
  cell,
  carry,
  column,
  dig,
  fresh,
  flowerX,
  height,
  hoofs,
  load,
  origin,
  pathPoint,
  place,
  pour,
  surface,
  testWalk,
  type Bed,
  type Land,
} from '../../src/ui/infinity-galaxy/pebble-paths/scree';
const ids = (s: Land) =>
  [...s.stock.amber, ...s.stock.slate, ...s.cup, ...s.columns.flat()]
    .map((g) => g.id)
    .sort((a, b) => a - b);
function assertRest(b: Bed, s: Land) {
  for (let i = 0; i < COUNT; i++) {
    const c = column(s.columns, i),
      top = c.at(-1);
    if (!top) continue;
    for (const j of [i - 1, i + 1])
      if (j >= 0 && j < COUNT)
        expect(
          height(b, s.columns, i) - height(b, s.columns, j),
        ).toBeLessThanOrEqual(top.kind === 'amber' ? 1 : 2);
  }
}
describe.each<Bed>(['bell', 'star'])('%s alpine trail', (bed) => {
  it('drops just the selected grains under the spout and settles each at its own position', () => {
    const s = fresh(bed),
      x = centre(aim[bed]) + 0.8,
      held = carry(s, x, 117),
      d = pour(bed, held, 17);
    expect(d.columns.flat()).toHaveLength(17);
    expect(d.cup).toEqual(s.cup.slice(17));
    expect(ids(d)).toEqual(ids(s));
    expect(s.columns.flat()).toHaveLength(0);
    for (const journey of d.moved) {
      const i = d.columns.findIndex((c) =>
          c.some((g) => g.id === journey.grain.id),
        ),
        z = column(d.columns, i).findIndex((g) => g.id === journey.grain.id);
      expect(journey.points[0]).toEqual({ x, y: 117 });
      expect(journey.points.at(-1)).toEqual(place(bed, i, z));
      for (let k = 2; k < journey.points.length; k++) {
        const a = journey.points[k - 1],
          b = journey.points[k];
        expect(a && b && b.y > a.y).toBe(true);
      }
    }
    assertRest(bed, d);
    expect(pour(bed, held, 0)).toBe(held);
  });
  it('round and angular tops settle to different repose angles, while untouched layers keep their identities', () => {
    const s = fresh(bed),
      a = pour(bed, s, CAP),
      blue = pour(bed, load(s, 'slate'), CAP);
    expect(a.columns.map((c) => c.length)).not.toEqual(
      blue.columns.map((c) => c.length),
    );
    assertRest(bed, a);
    assertRest(bed, blue);
    const i = cell(s.x),
      added = pour(bed, carry(load(a, 'slate'), centre(6)), CAP);
    expect(added.columns[i]).toEqual(a.columns[i]);
    expect(ids(added)).toEqual(ids(s));
  });
  it('turns the ibex back before the unclimbable stance, then lets the same excavated material repair the slope', () => {
    const s = fresh(bed),
      first = testWalk(bed, s);
    expect(first.success).toBe(false);
    expect(first.positions.at(-1)).toBe(first.peak - 24);
    let base = pour(bed, s, CAP);
    if (bed === 'bell') base = pour(bed, load(base, 'amber'), CAP);
    expect(testWalk(bed, base).success).toBe(true);
    const crest = bed === 'bell' ? 23 : 26,
      toe = bed === 'bell' ? 18 : 22;
    const spoil = pour(bed, carry(load(base, 'slate'), centre(crest)), 16);
    expect(testWalk(bed, spoil).success).toBe(false);
    const lifted = dig(bed, spoil, crest);
    expect(lifted.cup).toHaveLength(24);
    const hillsideIds = spoil.columns
      .flat()
      .map((g) => g.id)
      .sort((a, b) => a - b);
    expect(lifted.cup.every((g) => hillsideIds.includes(g.id))).toBe(true);
    const fixed = pour(bed, carry(lifted, centre(toe)), CAP);
    expect(
      fixed.columns
        .flat()
        .map((g) => g.id)
        .sort((a, b) => a - b),
    ).toEqual(hillsideIds);
    expect(ids(fixed)).toEqual(ids(s));
    assertRest(bed, fixed);
    const walk = testWalk(bed, fixed);
    expect(walk.success).toBe(true);
    expect(walk.positions[0]).toBe(origin(bed));
    expect(walk.positions.at(-1)).toBe(flowerX(bed));
    for (const x of walk.positions) {
      const feet = hoofs(bed, fixed, x);
      expect(
        feet.filter((p) => Math.abs(p.y - p.ground) < 0.001).length,
      ).toBeGreaterThanOrEqual(2);
      for (const p of feet) {
        expect(p.ground).toBe(surface(bed, fixed.columns, p.x));
        expect(p.y).toBeLessThanOrEqual(p.ground + 1e-8);
      }
    }
  });
  it('keeps bedrock, inventory and the parcel finite at edges and when only bare stone is scooped', () => {
    let s = fresh(bed);
    const all = ids(s);
    expect(dig(bed, s, 0)).toBe(s);
    expect(carry(s, -999, 0).x).toBe(centre(1));
    expect(carry(s, 999, 999).x).toBe(centre(COUNT - 2));
    for (let i = 0; i < 6; i++) s = pour(bed, load(s, 'slate'), 999);
    expect(s.columns.flat().filter((g) => g.kind === 'slate')).toHaveLength(
      240,
    );
    expect(load(s, 'slate').cup).toEqual([]);
    expect(ids(s)).toEqual(all);
    expect(
      pathPoint(
        [
          { x: 0, y: 0 },
          { x: 0, y: 8 },
          { x: 4, y: 8 },
        ],
        0.75,
      ),
    ).toEqual({ x: 1, y: 8 });
  });
});
