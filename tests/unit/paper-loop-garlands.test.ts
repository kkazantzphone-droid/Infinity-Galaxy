import { describe, expect, it } from 'vitest';
import {
  acrossSeam,
  centre,
  fresh,
  join,
  nearestOnLine,
  paperPoint,
  pullPaper,
  ready,
  rings,
  rollWheel,
  stamp,
  turnEnd,
  unroll,
  type Side,
} from '../../src/ui/infinity-galaxy/paper-loop-garlands/loops';
describe('Jutta’s joined paper edges', () => {
  it('traces both rails around the seam into either two independent rings or one double circuit', () => {
    for (const half of [false, true]) {
      const s = rollWheel(join({ ...fresh(), half }), 1);
      const shapes = rings(s);
      expect(shapes).toEqual(half ? [[-1, 1]] : [[-1], [1]]);
      for (const pull of [0, 0.5, 1])
        for (const side of [-1, 1] as Side[])
          for (const v of [0.12, 0.64, 0.98]) {
            const a = paperPoint({ ...s, pull }, 1, v * side, side),
              next = acrossSeam(s, side),
              b = paperPoint({ ...s, pull }, 0, v * next, next);
            expect(a.x).toBeCloseTo(b.x, 7);
            expect(a.y).toBeCloseTo(b.y, 7);
            expect(a.z).toBeCloseTo(b.z, 7);
          }
    }
  });
  it('keeps uncut paper together and requires a child to open the result before hanging', () => {
    const s = fresh();
    expect(rollWheel(s, 0.5)).toBe(s);
    const made = join(turnEnd(s));
    expect(turnEnd(made)).toBe(made);
    expect(rings(rollWheel(made, 0.99))).toEqual([]);
    const cut = rollWheel(made, 1);
    expect(ready(cut, true)).toBe(false);
    expect(ready(pullPaper(cut, 0.7), true)).toBe(true);
    expect(ready(pullPaper(cut, 0.7), false)).toBe(false);
  });
  it('follows nearby painted centreline points and retains both material marks on a retry', () => {
    const s = join(stamp(fresh(), 0.4, -1, 'star')),
      p = centre(s, 0.23);
    expect(nearestOnLine(s, p.x, p.y, 0.17)).toBeCloseTo(0.23, 2);
    expect(nearestOnLine(s, -15, -100, 0.17)).toBe(0.17);
    expect(unroll(rollWheel(s, 1)).marks).toEqual(s.marks);
    expect(stamp(s, 0.2, 1, 'star')).toBe(s);
  });
});
