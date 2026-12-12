import { describe, it, expect } from 'vitest';
import {
  create,
  wind,
  lift,
  bind,
  pegs,
  rowGoal,
  hookShape,
  pillars,
  finishedRows,
  type Stage,
  type Peg,
} from '../../src/ui/infinity-galaxy/peg-knit-caterpillars/stitches';
describe('the four-peg knitting spool', () => {
  it('needs a second strand and the same loop cannot be cast twice', () => {
    const start = create(0);
    expect(lift(start, 0)).toBe(start);
    expect(bind(start)).toBe(start);
    const laid = wind(start, 'honey');
    expect(wind(laid, 'leaf')).toBe(laid);
    const caught = lift(laid, 3);
    expect(lift(caught, 3)).toBe(caught);
    expect(caught.live[3]).toMatchObject({ id: 7, parent: 3, yarn: 'honey' });
    expect(caught.live[0]).toBe(start.live[0]);
    expect(start.rows).toHaveLength(0);
  });
  it.each([0, 1] as Stage[])(
    'keeps every parent and the actual order for toy %s',
    (stage) => {
      let work = create(stage);
      const sequence: Peg[] = [2, 0, 3, 1];
      for (let row = 0; row < rowGoal(stage); row++) {
        work = wind(work, row % 2 ? 'leaf' : 'berry');
        for (const peg of sequence) work = lift(work, peg);
        expect(work.rows[row]?.order).toEqual(sequence);
        expect(work.working).toBeNull();
      }
      expect(wind(work, 'pool')).toBe(work);
      const tied = bind(work);
      expect(tied.bound).toBe(true);
      expect(bind(tied)).toBe(tied);
      const rows = finishedRows(tied);
      for (let n = 1; n < rows.length; n++)
        for (const p of pegs)
          expect(rows[n]?.[p]?.parent).toBe(rows[n - 1]?.[p]?.id);
    },
  );
  it('the lower loop actually rises past each wooden cap', () => {
    for (const p of pegs) {
      const cap = pillars[p].y - 84;
      expect(hookShape(p, 0).tip.y).toBeGreaterThan(cap);
      expect(hookShape(p, 1).tip.y).toBeLessThan(cap);
      expect(hookShape(p, 0).loop).not.toBe(hookShape(p, 0.5).loop);
    }
  });
});
