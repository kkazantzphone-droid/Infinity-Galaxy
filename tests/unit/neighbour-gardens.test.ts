import { it, expect } from 'vitest';
import {
  borders,
  gardens,
  inspectGarden,
} from '../../src/ui/infinity-galaxy/neighbour-gardens/plan';
import {
  cellAt,
  cells,
  empty,
  flowers,
  nearest,
  plot,
  put,
  touchingCorners,
  walls,
} from '../../src/ui/infinity-galaxy/neighbour-gardens/planting';
it('lets the children plant matching bells across the real first-garden corner while the adjacent side still rejects them', () => {
  const m = gardens[0],
    arrangement = ['bell', 'star', 'daisy', 'star', 'bell'] as const;
  expect(inspectGarden(m, arrangement)).toEqual({
    clashes: [],
    complete: true,
  });
  expect(touchingCorners(m)).toContainEqual({
    a: 0,
    b: 4,
    point: { x: plot.x + 2 * plot.w, y: plot.y + plot.h },
  });
  const lines = walls(m).filter((v) => v.b >= 0),
    pair = (a: number, b: number) =>
      lines.filter((w) => Math.min(w.a, w.b) === a && Math.max(w.a, w.b) === b);
  expect(pair(0, 4)).toHaveLength(0);
  expect(pair(0, 1).length).toBeGreaterThan(0);
  expect(
    inspectGarden(m, ['bell', 'bell', 'daisy', 'star', 'bell']).clashes,
  ).toContainEqual([0, 1]);
});
it('keeps individual roots and actual atlas pollen on every planted cell, replacing only the chosen connected bed', () => {
  const m = gardens[0],
    cell = 0,
    t = cells(m)[0];
  if (!t) throw new Error('Missing first planting cell');
  const garden = put(empty(), m, cell, 'bell', { x: t.x + 37, y: t.y + 78 });
  const original = flowers(m, garden),
    first = original.find((f) => f.cell === cell);
  if (!first) throw new Error('Missing planted bell');
  expect(cellAt(first.root)).toBe(cell);
  expect(first.root).toEqual({ x: t.x + 37, y: t.y + 78 });
  expect(first.head.x - first.root.x).toBeCloseTo(((178 - 128) * 83) / 256, 7);
  expect(nearest(original, first.head)?.cell).toBe(cell);
  expect(nearest(original, { x: -25, y: -25 })).toBeUndefined();
  const both = put(garden, m, 2, 'daisy');
  expect(flowers(m, both).filter((f) => f.id === 0)).toEqual(original);
  expect(put(both, m, 16, 'pearl')).toBe(both);
  expect(cellAt({ x: plot.x - 1, y: plot.y })).toBeNull();
});
it('counts an extended shared border once and excludes corners', () => {
  expect(
    borders([
      [0, 1],
      [2, 3],
    ]).sort(),
  ).toEqual([
    [0, 1],
    [0, 2],
    [1, 3],
    [2, 3],
  ]);
  expect(
    borders([
      [0, 1],
      [0, 1],
    ]),
  ).toEqual([[0, 1]]);
});
it('keeps unplanted beds pending and marks each actual clashing border', () => {
  expect(
    inspectGarden(
      [
        [0, 1],
        [2, 3],
      ],
      [null, null, null, null],
    ),
  ).toEqual({ clashes: [], complete: false });
  expect(
    inspectGarden(
      [
        [0, 1],
        [2, 3],
      ],
      ['bell', 'bell', 'star', 'bell'],
    ).clashes,
  ).toEqual([
    [0, 1],
    [1, 3],
  ]);
});
it('accepts multiple arrangements on both illustrated maps', () => {
  for (const a of ['bell', 'pearl'] as const) {
    expect(
      inspectGarden(gardens[0], [a, 'star', 'daisy', 'star', a]).complete,
    ).toBe(true);
    expect(
      inspectGarden(gardens[1], [
        a,
        'star',
        a,
        'star',
        'daisy',
        a === 'bell' ? 'pearl' : 'bell',
      ]).complete,
    ).toBe(true);
  }
});
