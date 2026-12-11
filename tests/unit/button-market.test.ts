import { describe, expect, it } from 'vitest';
import {
  canDress,
  goods,
  matches,
  offers,
  opening,
  proposal,
  sorted,
  trade,
  type Good,
  type Market,
  type Offer,
} from '../../src/ui/infinity-galaxy/button-market/barter';
function perform(s: Market, id: Offer, reverse = false) {
  let next = trade(s, { type: 'offer', id });
  if (reverse) next = trade(next, { type: 'reverse' });
  for (const item of proposal(next).want)
    next = trade(next, { type: 'put', id: item });
  return trade(next, { type: 'accept' });
}
describe('Nima’s reciprocal craft trades', () => {
  it('keeps real items through incomplete, extra and withdrawn offers', () => {
    let s = trade(opening, { type: 'put', id: 'feather' });
    expect(s.bag).not.toContain('feather');
    expect(s.cloth).toEqual(['feather']);
    s = trade(s, { type: 'accept' });
    expect(s.result).toBe('missing');
    expect(s.cloth).toEqual(['feather']);
    s = trade(s, { type: 'put', id: 'flower' });
    expect(matches(s)).toBe(true);
    s = trade(s, { type: 'put', id: 'spool' });
    expect(matches(s)).toBe(false);
    s = trade(s, { type: 'take', id: 'spool' });
    s = trade(s, { type: 'withdraw' });
    expect(s.bag).toEqual(opening.bag);
    expect(trade(s, { type: 'put', id: 'leaf' })).toBe(s);
  });
  it('supports all four outfits, with both pinning orders and genuine inverse swaps', () => {
    for (const button of ['shell', 'leaf'] as const)
      for (const ribbon of ['blue', 'coral'] as const) {
        let s = opening;
        if (button === 'leaf') s = perform(s, 'cone');
        if (ribbon === 'coral') s = perform(s, 'tassel');
        s = perform(s, ribbon);
        const before = s;
        s = perform(s, button);
        expect(canDress(s)).toBe(true);
        expect(perform(s, button, true).bag).toEqual(before.bag);
        expect(trade(s, { type: 'undo' }).bag).toEqual(before.bag);
        for (const order of [
          [button, ribbon],
          [ribbon, button],
        ] as const) {
          let outfit = trade(s, { type: 'dress' });
          for (const id of order) outfit = trade(outfit, { type: 'pin', id });
          expect(outfit.phase).toBe('show');
          expect(outfit.pinned).toEqual(order);
          expect(outfit.bag).toEqual([]);
        }
      }
  });
  it('never duplicates or destroys a craft input on any reachable forward or reverse transaction', () => {
    const seen = new Set<string>(),
      queue: Market[] = [opening];
    while (queue.length) {
      const s = queue.pop();
      if (!s) break;
      const key = sorted(s.bag).join(':');
      if (seen.has(key)) continue;
      seen.add(key);
      for (const id of offers)
        for (const reverse of [false, true]) {
          const next = perform(s, id, reverse);
          if (next.result !== 'swapped') continue;
          const signature = (items: readonly Good[]) =>
            items.reduce(
              (sum, k) => sum + (k === 'shell' || k === 'leaf' ? 2 : 1),
              0,
            );
          expect(signature(next.bag)).toBe(3);
          expect(next.bag.every((k) => goods.includes(k))).toBe(true);
          expect(perform(next, id, !reverse).bag).toEqual(s.bag);
          queue.push(next);
        }
    }
    expect(seen.size).toBeGreaterThan(10);
  });
});
