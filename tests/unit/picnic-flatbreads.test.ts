import { describe, it, expect } from 'vitest';
import {
  cell,
  firstCut,
  firstPin,
  fits,
  height,
  lift,
  lump,
  roll,
  stencil,
  width,
  type Sheet,
} from '../../src/ui/infinity-galaxy/picnic-flatbreads/dough';
const total = (v: number[]) => v.reduce((sum, n) => sum + n, 0);
function flatten(shape: 'leaf' | 'bird') {
  let s = { sheet: lump(shape), pin: firstPin() };
  for (const x of [22, 8, 19]) s = roll(s.sheet, s.pin, { x, y: 8 });
  return s.sheet;
}
describe('pressing two seeded dough sheets', () => {
  it('thins only the contact rows and conserves both dough and embedded fruit', () => {
    const base = lump('leaf'),
      next = roll(base, firstPin(), { x: 22, y: 8 }).sheet;
    for (const key of ['dough', 'berry'] as const)
      expect(total(next[key])).toBeCloseTo(total(base[key]), 9);
    expect(next.dough[cell(15, 8)]).toBeLessThan(base.dough[cell(15, 8)] ?? 0);
    expect(next.dough.filter((h) => h > 0.1).length).toBeGreaterThan(
      base.dough.filter((h) => h > 0.1).length,
    );
    for (let x = 0; x < width; x++)
      expect(next.dough[cell(x, 4)]).toBe(base.dough[cell(x, 4)]);
  });
  it('moving along the length of the pin repositions it without thinning the dough', () => {
    const s = lump('bird'),
      next = roll(s, firstPin(), { x: 15, y: 13 });
    expect(next.sheet).toBe(s);
    expect(next.pin.turns).toBe(0);
  });
  it('turning the roller spreads the same dough in a different direction and works at the edges', () => {
    const base = lump('bird');
    const a = roll(base, firstPin(), { x: 30, y: 8 }),
      b = roll(base, { ...firstPin(), axis: 'y' }, { x: 15, y: 16 });
    expect(a.sheet.dough).not.toEqual(b.sheet.dough);
    for (const s of [a, b]) {
      expect(total(s.sheet.dough)).toBeCloseTo(total(base.dough), 9);
      expect(s.sheet.dough).toHaveLength(width * height);
    }
  });
  it('rejects thick or missing dough and lifts exactly the material inside either outline', () => {
    for (const shape of ['leaf', 'bird'] as const) {
      const initial = lump(shape),
        flat = flatten(shape),
        stamp = firstCut();
      expect(fits(shape, initial, stamp)).toBe('thick');
      expect(lift(shape, flat, { ...stamp, x: 0 })).toBeNull();
      const bread = lift(shape, flat, stamp);
      expect(bread).toBeTruthy();
      if (!bread) throw Error('Missing bread');
      for (const key of ['dough', 'berry'] as const)
        expect(
          total(bread.remaining[key]) +
            bread.pieces.reduce(
              (v, i, j) => v + (flat[key][i] ?? 0) * (bread.fractions[j] ?? 0),
              0,
            ),
        ).toBeCloseTo(total(flat[key]), 9);
      expect(bread.fractions.some((f) => f > 0.1 && f < 0.9)).toBe(true);
      for (const [j, i] of bread.pieces.entries())
        expect(bread.remaining.dough[i]).toBeCloseTo(
          (flat.dough[i] ?? 0) * (1 - (bread.fractions[j] ?? 0)),
          10,
        );
    }
  });
  it('keeps individual cutter positions, bird orientation and the flecks selected by each child', () => {
    const sheet: Sheet = flatten('bird'),
      cut = firstCut(),
      turn = { x: cut.x - 1, y: cut.y, quarter: 1 };
    expect(stencil('bird', cut)).not.toEqual(stencil('bird', turn));
    const a = lift('bird', sheet, cut),
      b = lift('bird', sheet, turn);
    expect(a && b).toBeTruthy();
    expect(a?.pieces.map((i) => sheet.berry[i])).not.toEqual(
      b?.pieces.map((i) => sheet.berry[i]),
    );
  });
});
