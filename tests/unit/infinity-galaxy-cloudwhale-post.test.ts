import { describe, expect, it } from 'vitest';
import {
  POSTAL_ORDERS,
  liftStamp,
  openPostbag,
  placeStamp,
  postLetter,
  remainingPostage,
} from '../../src/domain/infinity-galaxy/cloudwhale-post';

describe('Cloudwhale Post Office', () => {
  it('accepts precisely the physical pairs which cover the strip, in either order', () => {
    for (const [delivered, order] of POSTAL_ORDERS.entries()) {
      const blank = { ...openPostbag(), delivered };
      for (const first of order.stamps) {
        const one = placeStamp(blank, first);
        for (const second of order.stamps) {
          const two = placeStamp(one, second);
          const fits = first !== second && first + second === order.width;
          expect(postLetter(two).delivered).toBe(delivered + Number(fits));
          if (fits) {
            expect(remainingPostage(two)).toBe(0);
            expect(postLetter(two).chosen).toEqual([]);
          }
        }
      }
    }
  });

  it('lets the child recover from overhang, a short strip and undo', () => {
    const start = openPostbag();
    const oversize = placeStamp(start, 4);
    expect(oversize.chosen).toEqual([]);
    expect(oversize.tried).toBe(4);
    const one = placeStamp(oversize, 1);
    expect(one.tried).toBeNull();
    expect(liftStamp(one)).toEqual(start);
    expect(postLetter(one)).toBe(one);
    const rejected = placeStamp(one, 4);
    expect(rejected.chosen).toEqual([1]);
    expect(remainingPostage(rejected)).toBe(2);
    expect(postLetter(placeStamp(rejected, 2)).delivered).toBe(1);
    const finalLetter = { ...start, delivered: 2 };
    const short = placeStamp(placeStamp(finalLetter, 2), 3);
    expect(short.chosen).toEqual([2]);
    expect(short.tried).toBe(3);
  });

  it('delivers three distinct letters and makes the ending stable', () => {
    let bag = openPostbag();
    for (const [a, b] of [
      [1, 2],
      [2, 3],
      [2, 4],
    ] as const) {
      bag = postLetter(placeStamp(placeStamp(bag, a), b));
    }
    expect(bag.delivered).toBe(3);
    expect(postLetter(bag)).toBe(bag);
    expect(placeStamp(bag, 2)).toBe(bag);
    expect(openPostbag().delivered).toBe(0);
  });
});
