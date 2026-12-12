import { describe, expect, it } from 'vitest';
import {
  bend,
  delivered,
  fibre,
  freeRadius,
  fresh,
  geometry,
  insert,
  maxLength,
  objectRadius,
  parcels,
  raise,
  strandAt,
  turns,
} from '../../src/ui/infinity-galaxy/woven-sleeves/braid';
describe('Solveig’s load-bearing braided sleeves', () => {
  it('rests on the mat after a subpixel touch return and can receive the next parcel', () => {
    const lifted = raise(fresh('chart'), 52);
    const down = raise(lifted, 0.000060796765865);
    expect(down.height).toBe(0);
    expect(insert(bend(down, 142), 95).depth).toBe(81);
    expect(raise(lifted, 1).height).toBe(1);
  });
  it('trades length for radius while both helical families keep the same material length', () => {
    let last = Infinity;
    for (let l = 98; l <= 228; l += 5) {
      const r = freeRadius(l);
      expect(r).toBeLessThan(last);
      last = r;
      expect(Math.hypot(l, 2 * Math.PI * turns * r)).toBeCloseTo(fibre, 10);
    }
    const { length, radius } = geometry(bend(fresh('chart'), 142));
    expect(strandAt(length, radius, 0, 1, 0)).toEqual(
      strandAt(length, radius, 0, -1, 0),
    );
    expect(strandAt(length, radius, 0, 1, 0.25).y).toBeCloseTo(
      -strandAt(length, radius, 0, -1, 0.25).y,
      8,
    );
  });
  it('stops at the first fitting section of the tapered flower wrapper', () => {
    const s = fresh('flowers'),
      touch = insert(s, 124);
    expect(touch.mood).toBe('rim');
    expect(touch.depth).toBeGreaterThan(0);
    expect(touch.depth).toBeLessThan(77);
    expect(objectRadius('flowers', touch.depth)).toBeCloseTo(
      freeRadius(s.requested),
      7,
    );
    expect(geometry(touch).pressure).toBeCloseTo(0, 6);
    const wider = bend(touch, 112),
      placed = insert(wider, 80);
    expect(placed.depth).toBeGreaterThan(80);
    expect(placed.mood).toBe('inside');
  });
  it('can only pick up the actual sufficiently enclosed parcel', () => {
    for (const parcel of ['chart', 'flowers'] as const) {
      const open = bend(fresh(parcel), 112),
        shallow = bend(insert(open, 24), maxLength);
      expect(raise(shallow, 58).mood).toBe('slip');
      const seated = insert(open, 134),
        tight = bend(seated, maxLength),
        g = geometry(tight);
      expect(g.radius).toBeCloseTo(parcels[parcel].radius, 8);
      expect(g.grip).toBeGreaterThanOrEqual(parcels[parcel].mass);
      expect(insert(tight, -20).depth).toBe(seated.depth);
      const up = raise(tight, 60);
      expect(delivered(up)).toBe(true);
      const dropped = bend(up, 100);
      expect(dropped.carried).toBe(false);
      expect(dropped.depth).toBe(-14);
      const down = raise(up, 0),
        opening = bend(down, 100);
      expect(insert(opening, -67).depth).toBe(seated.depth - 67);
    }
  });
});
