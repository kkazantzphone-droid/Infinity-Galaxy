import { describe, expect, it } from 'vitest';
import {
  crossings,
  neighbors,
  opening,
  sky,
  suggestedPair,
  windLines,
  type Pair,
} from '../../src/ui/infinity-galaxy/kite-meadow/reels';

describe('Nori’s Kite Meadow', () => {
  it('lets exploratory swaps cross the strings and restores the exact earlier order with Undo', () => {
    expect(crossings(opening.reels)).toBe(3);
    const tangled = windLines(opening, { type: 'swap', pair: 1 });
    expect(tangled.reels).toEqual([2, 3, 0, 1]);
    expect(crossings(tangled.reels)).toBe(4);
    expect(windLines(tangled, { type: 'rise' })).toBe(tangled);
    expect(windLines(tangled, { type: 'undo' })).toBe(opening);
    expect(opening.reels).toEqual([2, 0, 3, 1]);
  });

  it('reaches straight lines one swap at a time and undoes the last exchange even after flight', () => {
    let state = opening;
    for (const [step, pair] of ([0, 2, 1] as const).entries()) {
      expect(suggestedPair(state.reels)).toBe(pair);
      state = windLines(state, { type: 'swap', pair });
      expect(crossings(state.reels)).toBe(2 - step);
    }
    expect(state.reels).toEqual(sky);
    expect(state.flying).toBe(false);
    expect(suggestedPair(state.reels)).toBeUndefined();
    const flying = windLines(state, { type: 'rise' });
    expect(flying.flying).toBe(true);
    expect(windLines(flying, { type: 'swap', pair: 1 })).toBe(flying);
    expect(windLines(flying, { type: 'undo' }).reels).toEqual([0, 2, 1, 3]);
    expect(windLines(flying, { type: 'replay' })).toBe(opening);
  });

  it('provides a one-crossing improvement from every reachable tangled layout', () => {
    const seen = new Set<string>();
    const queue = [opening];
    for (const state of queue) {
      const key = state.reels.join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      const pair = suggestedPair(state.reels);
      if (pair === undefined) {
        expect(state.reels).toEqual(sky);
        continue;
      }
      const swap = (neighbor: Pair) =>
        windLines(state, { type: 'swap', pair: neighbor });
      expect(crossings(swap(pair).reels)).toBe(crossings(state.reels) - 1);
      queue.push(...neighbors.map(swap));
    }
    expect(seen.size).toBe(24);
  });
});
