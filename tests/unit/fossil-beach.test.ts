import { describe, expect, it } from 'vitest';
import {
  brushBeach,
  footprint,
  opening,
} from '../../src/ui/infinity-galaxy/fossil-beach/brushing';
import type {
  BeachState,
  Fossil,
} from '../../src/ui/infinity-galaxy/fossil-beach/brushing';
function stroke(state: BeachState, x: number, y: number, endX = x, endY = y) {
  return brushBeach(state, {
    type: 'stroke',
    from: { x, y },
    to: { x: endX, y: endY },
  });
}
function uncover(state: BeachState, fossil: Fossil) {
  const rows = fossil === 'ammonite' ? [29, 42, 54, 64] : [33, 45, 57, 65];
  for (const y of rows) {
    state = stroke(
      state,
      fossil === 'ammonite' ? 14 : 58,
      y,
      fossil === 'ammonite' ? 44 : 87,
    );
    if (state.found.includes(fossil)) break;
  }
  return state;
}
describe('Bramble’s fossil beach', () => {
  it('only removes sand within a local stroke and never pays twice for the same area', () => {
    const empty = stroke(opening, 50.5, 89.5);
    expect(empty.phase).toBe('miss');
    expect(empty.cleared).toBe(opening.cleared);
    expect(footprint(empty.cleared)).toBe('');
    const first = stroke(empty, 18, 42, 35);
    expect(first.progress.ammonite).toBeGreaterThan(0);
    expect(first.progress.ammonite).toBeLessThan(100);
    expect(first.progress.fern).toBe(0);
    expect(footprint(first.cleared)).not.toBe('');
    const reverse = stroke(first, 35, 42, 18);
    expect(reverse.cleared).toBe(first.cleared);
    expect(reverse.progress).toBe(first.progress);
    const across = stroke(first, 28, 30, 28, 55);
    expect(across.cleared.size).toBeGreaterThan(first.cleared.size);
  });
  it.each([
    ['ammonite', 'fern'],
    ['fern', 'ammonite'],
  ] as const)(
    'finds %s then %s and keeps both visible until the trip to the shore',
    (first, second) => {
      const one = uncover(opening, first);
      expect(one.found).toEqual([first]);
      expect(one.phase).toBe('found');
      expect(brushBeach(one, { type: 'shore' })).toBe(one);
      const tail = brushBeach(one, {
        type: 'stroke',
        from: one.brush,
        to: { x: one.brush.x + 1, y: one.brush.y },
        continuing: true,
      });
      expect(tail.phase).toBe('found');
      const miss = stroke(tail, 50.5, 89.5);
      expect(miss.phase).toBe('miss');
      expect(miss.progress[first]).toBe(100);
      const both = uncover(miss, second);
      expect(both.phase).toBe('ready');
      expect(both.found).toEqual([first, second]);
      expect(stroke(both, 50.5, 89.5)).toBe(both);
      const past = brushBeach(both, { type: 'shore' });
      expect(past.phase).toBe('shore');
      expect(brushBeach(past, { type: 'replay' })).toBe(opening);
    },
  );
  it('supports separate keyboard dabs and sweeping with the brush held down', () => {
    const positioned = brushBeach(opening, {
      type: 'move',
      direction: 'right',
    });
    expect(positioned.cleared).toBe(opening.cleared);
    const dab = brushBeach(positioned, { type: 'dab' });
    expect(dab.progress.ammonite).toBeGreaterThan(0);
    const swept = brushBeach(dab, {
      type: 'move',
      direction: 'down',
      brushing: true,
    });
    expect(swept.cleared).toEqual(stroke(dab, 29, 38, 29, 46).cleared);
  });
});
