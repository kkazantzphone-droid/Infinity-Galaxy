import { describe, expect, it } from 'vitest';
import {
  basketAt,
  liftLid,
  nextBasket,
  opening,
  places,
} from '../../src/ui/infinity-galaxy/picnic-baskets/pairs';
import type {
  PicnicState,
  Slot,
  Treat,
} from '../../src/ui/infinity-galaxy/picnic-baskets/pairs';
const open = (state: PicnicState, slot: Slot) =>
  liftLid(state, { type: 'open', slot });

describe('Hattie’s picnic baskets', () => {
  it('only shows what was opened, then lets the next basket replace the two different treats', () => {
    for (const slot of places)
      expect(basketAt(opening, slot)).toEqual({ state: 'closed' });
    const first = open(opening, 0);
    expect(basketAt(first, 0)).toEqual({ state: 'open', treat: 'pear' });
    const two = open(first, 1);
    expect(two.phase).toBe('mismatch');
    expect(two.open).toEqual([0, 1]);
    expect(basketAt(two, 1)).toEqual({ state: 'open', treat: 'raspberry' });
    const next = open(two, 2);
    expect(next.open).toEqual([2]);
    expect(basketAt(next, 0)).toEqual({ state: 'closed' });
    expect(basketAt(next, 1)).toEqual({ state: 'closed' });
    expect(basketAt(next, 2)).toEqual({ state: 'open', treat: 'honey-cake' });
    expect(liftLid(two, { type: 'close' }).open).toEqual([]);
    expect(open(two, 0).open).toEqual([]);
    expect(open(first, 0).served).toEqual([]);
  });
  it('preserves discovered pairs on retry and advances keyboard focus past matched baskets', () => {
    const matched = open(open(opening, 0), 4);
    expect(matched.served).toEqual(['pear']);
    expect(basketAt(matched, 0)).toEqual({ state: 'matched', treat: 'pear' });
    expect(open(matched, 4)).toBe(matched);
    expect(nextBasket(matched, 3, 1)).toBe(5);
    const retry = liftLid(open(open(matched, 1), 2), { type: 'close' });
    expect(retry.served).toEqual(['pear']);
    expect(basketAt(retry, 4).state).toBe('matched');
    expect(liftLid(retry, { type: 'serve' })).toBe(retry);
  });
  it('serves exactly three pairs in every replay deal, which can be solved from remembered open treats', () => {
    let state: PicnicState = opening;
    const patterns = new Set<string>();
    for (let n = 0; n < 3; n++) {
      const observed = new Map<Treat, Slot[]>();
      const pattern: Treat[] = [];
      for (const slot of places) {
        state = open(state, slot);
        const face = basketAt(state, slot);
        if (face.state !== 'open')
          throw new Error('Expected to see the treat.');
        pattern.push(face.treat);
        observed.set(face.treat, [...(observed.get(face.treat) ?? []), slot]);
        state = open(state, slot);
      }
      patterns.add(pattern.join(','));
      for (const slots of observed.values()) {
        if (slots.length !== 2)
          throw new Error('Expected two matching baskets.');
        for (const slot of slots) state = open(state, slot);
      }
      expect(state.phase).toBe('ready');
      expect(state.served).toHaveLength(3);
      expect(open(state, 2)).toBe(state);
      state = liftLid(state, { type: 'serve' });
      expect(state.phase).toBe('picnic');
      state = liftLid(state, { type: 'replay' });
      expect(state.phase).toBe('choose');
      expect(state.served).toEqual([]);
    }
    expect(patterns.size).toBe(3);
  });
});
