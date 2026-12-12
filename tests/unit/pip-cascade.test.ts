import { expect, it } from 'vitest';
import {
  distinctArrival,
  pocket,
} from '../../src/ui/infinity-galaxy/pip-cascade/paths';
import type { Side } from '../../src/ui/infinity-galaxy/pip-cascade/paths';
it('three rows have one, three, three and one distinct ways to reach their pockets', () => {
  let paths: Side[][] = [[]];
  for (let i = 0; i < 3; i++)
    paths = paths.flatMap((p) => [p.concat('L'), p.concat('R')]);
  expect(
    [0, 1, 2, 3].map((n) => paths.filter((p) => pocket(p) === n).length),
  ).toEqual([1, 3, 3, 1]);
});
it('keeps different arrival paths and declines duplicate or unfinished drops', () => {
  const first: Side[] = ['R', 'L', 'L'];
  expect(distinctArrival(['L', 'R', 'L'], [first], 3, 1)).toBe(true);
  expect(distinctArrival(first, [first], 3, 1)).toBe(false);
  expect(distinctArrival(['R'], [], 3, 1)).toBe(false);
});
