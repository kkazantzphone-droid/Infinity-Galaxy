import { describe, expect, it } from 'vitest';
import {
  available,
  corners,
  directions,
  dragFold,
  hinge,
  opening,
  panels,
  turnedTip,
  workFox,
} from '../../src/ui/infinity-galaxy/paper-fox/folding';
import type {
  Corner,
  Direction,
  FoxState,
  Point,
} from '../../src/ui/infinity-galaxy/paper-fox/folding';
const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function fold(state: FoxState, corner: Corner, direction: Direction) {
  return workFox(
    workFox(workFox(state, { type: 'select', corner }), {
      type: 'fold',
      direction,
    }),
    { type: 'settle' },
  );
}
describe('Paper Fox', () => {
  it('reflects each real tip over two different creases inside the original panel', () => {
    for (const corner of corners)
      for (const direction of directions) {
        const { tip, base } = panels[corner],
          goal = panels[corner][direction],
          edges = hinge(corner, direction);
        for (const i of [0, 1] as const) {
          expect(dist(edges[i], tip)).toBeCloseTo(dist(edges[i], goal), 8);
          expect(dist(tip, edges[i]) + dist(edges[i], base[i])).toBeCloseTo(
            dist(tip, base[i]),
            8,
          );
        }
        expect(turnedTip(corner, direction, 0)).toEqual(tip);
        expect(turnedTip(corner, direction, 1)).toEqual(goal);
        const midpoint = turnedTip(corner, direction, 0.5);
        expect(dist(midpoint, tip)).toBeCloseTo(dist(midpoint, goal), 8);
        expect(dragFold(corner, goal)).toMatchObject({
          dir: direction,
          lands: true,
          amount: 1,
        });
        expect(dragFold(corner, tip).lands).toBe(false);
      }
  });
  it('keeps an inward fold visible until undone and preserves the other ear and chosen ink', () => {
    let state = workFox(opening, { type: 'ink', ink: 'leaves' });
    state = fold(state, 'right', 'out');
    expect(available(state, 'nose')).toBe(false);
    state = fold(state, 'left', 'in');
    expect(state.pose).toBe('wrong');
    expect(state.folded).toEqual(['right']);
    expect(workFox(state, { type: 'select', corner: 'nose' })).toBe(state);
    state = workFox(workFox(state, { type: 'undo' }), { type: 'settle' });
    expect(state.pose).toBe('selected');
    expect(state.ink).toBe('leaves');
    expect(state.selected).toBe('left');
    state = fold(state, 'left', 'out');
    expect(available(state, 'nose')).toBe(true);
    state = fold(state, 'nose', 'in');
    expect(state.pose).toBe('wrong');
    expect(state.folded).toEqual(['right', 'left']);
  });
  it('accepts both ear orders and raises a recognizably earned fox only on request', () => {
    for (const order of [
      ['left', 'right'],
      ['right', 'left'],
    ] as const) {
      let state = opening;
      expect(workFox(state, { type: 'raise' })).toBe(state);
      for (const ear of order) state = fold(state, ear, 'out');
      state = fold(state, 'nose', 'out');
      expect(state.pose).toBe('ready');
      expect(state.folded).toEqual([...order, 'nose']);
      expect(workFox(state, { type: 'settle' })).toBe(state);
      state = workFox(state, { type: 'raise' });
      expect(state.pose).toBe('parade');
      expect(state.folded).toEqual([...order, 'nose']);
      expect(workFox(state, { type: 'replay' })).toBe(opening);
    }
  });
});
