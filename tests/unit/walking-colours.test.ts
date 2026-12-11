import { describe, it, expect } from 'vitest';
import {
  advance,
  bands,
  blank,
  blend,
  canHang,
  capillarity,
  depth,
  dry,
  inks,
  limit,
  moveClip,
  stamp,
  travel,
  water,
  type Ink,
} from '../../src/ui/infinity-galaxy/walking-colours/paper';
const ready = (ink: Ink) => stamp(blend(blank(ink), 0.35), { x: 12, h: 46 });
describe('Bibi’s walking dyes', () => {
  it('starts on dry cotton and a spot outside cannot stain the bench', () => {
    const r = blank('leaf');
    expect(stamp(r, { x: 61, h: 26 })).toBe(r);
    expect(moveClip(r, water + 20)).toBe(r);
    expect(advance(ready('leaf'), 5).front).toBe(0);
  });
  it('different deposit points and continuous mixtures belong to the child', () => {
    let r = blend(blank('berry'), 0.737);
    r = stamp(r, { x: -21.3, h: 51.5 });
    expect(r.share).toBe(0.737);
    expect(r.spot).toEqual({ x: -21.3, h: 51.5 });
    expect(blend(r, 7).share).toBe(0.8);
    const wet = moveClip(r, water + 7);
    expect(blend(wet, 0.2)).toBe(wet);
  });
  it('the lower edge hits the actual liquid, and contact with the ink washes both dyes away', () => {
    const r = ready('leaf');
    expect(moveClip(r, water + 45.9).washed).toBe(false);
    const drowned = moveClip(r, water + 46);
    expect(drowned.washed).toBe(true);
    expect(bands(drowned)).toEqual([]);
    expect(moveClip(drowned, dry).washed).toBe(true);
    expect(advance(drowned, 10)).toBe(drowned);
  });
  it('capillary distance squared grows linearly with time and independent frame subdivision', () => {
    const r = moveClip(ready('leaf'), water + 10);
    const first = advance(r, 0.5),
      second = advance(first, 1.3);
    expect((first.front - depth(r)) ** 2).toBeCloseTo(capillarity * 0.5, 8);
    expect(second.front).toBeCloseTo(advance(r, 1.8).front, 8);
    expect(bands(first).every((v) => v.h === 46)).toBe(true);
  });
  it.each(['berry', 'leaf'] as const)(
    'both %s pigments start together then move separate fractions of actual front travel',
    (ink) => {
      const r = advance(moveClip(ready(ink), water + 12), 6);
      const [lo, hi] = bands(r);
      if (!lo || !hi) throw new Error('Both pigment bands should be visible.');
      expect(lo?.h).toBeCloseTo(46 + inks[ink].slow.rf * travel(r), 8);
      expect(hi?.h).toBeCloseTo(46 + inks[ink].fast.rf * travel(r), 8);
      expect(hi.h).toBeGreaterThan(lo.h);
      expect(hi.x).toBe(r.spot?.x);
      expect(lo.x).toBe(r.spot?.x);
      expect((lo.rx * lo.ry) / (hi.rx * hi.ry)).toBeCloseTo(0.65 / 0.35, 8);
      expect(lo.paint).not.toBe(hi.paint);
    },
  );
  it('lifting arrests both dye centres; fresh immersion carries the same deposit farther', () => {
    const wet = advance(moveClip(ready('berry'), water + 8), 3),
      lifted = moveClip(wet, dry);
    expect(advance(lifted, 200)).toBe(lifted);
    expect(lifted.front).toBe(wet.front);
    const again = advance(moveClip(lifted, water + 11), 2);
    expect(again.front).toBeGreaterThan(wet.front);
    expect(again.spot).toEqual(wet.spot);
    expect(again.share).toBe(wet.share);
  });
  it('hanging needs two separated bands out of the bath and the water cannot pass the paper top', () => {
    const r = ready('leaf');
    expect(canHang(r)).toBe(false);
    const wet = advance(moveClip(r, water + 5), 5000);
    expect(wet.front).toBe(limit);
    expect(canHang(wet)).toBe(false);
    expect(canHang(moveClip(wet, dry))).toBe(true);
    expect(bands(wet).every((v) => v.h < limit)).toBe(true);
  });
});
