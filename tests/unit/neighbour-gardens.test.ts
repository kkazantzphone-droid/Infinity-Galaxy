import { it, expect } from 'vitest';
import {
  borders,
  gardens,
  inspectGarden,
} from '../../src/ui/infinity-galaxy/neighbour-gardens/plan';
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
      inspectGarden(gardens[0]!, [a, 'star', 'daisy', 'star', a]).complete,
    ).toBe(true);
    expect(
      inspectGarden(gardens[1]!, [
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
