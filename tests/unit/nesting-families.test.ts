import { describe, it, expect } from 'vitest';
import {
  X,
  Y,
  START,
  PARK,
  fresh,
  slide,
  collides,
  floorDepth,
  moveToy,
  centre,
  liftCap,
  seat,
  outer,
  fitLid,
  twist,
  twistAndSeat,
  contactPoint,
  opening,
  hitsCap,
  seamError,
} from '../../src/ui/infinity-galaxy/nesting-families/nesting';
describe('hollow turned wood', () => {
  it('feels the removed lid if it is parked across the approach, and has room above the properly nested head', () => {
    const obstructed = liftCap(fresh('owl'), { x: X, y: Y - 36 });
    const raised = moveToy(obstructed, { x: obstructed.toy.x, y: 228 }).toy;
    expect(moveToy(raised, { x: X, y: 228 }).blocked).toBe(true);
    for (const level of [1, 2] as const) {
      expect(
        hitsCap(level, { x: X, y: Y }, { x: X + 8, y: Y + floorDepth(level) }),
      ).toBe(false);
    }
  });
  it('permits lifting axially out of the collar before a lid can travel sideways', () => {
    const t = fresh('owl');
    expect(liftCap(t, { x: X + 70, y: Y - 3 }).cap.x).toBe(X);
    expect(liftCap(t, PARK).phase).toBe('fit');
    expect(t.cap).toEqual({ x: X, y: Y });
  });
  it.each([1, 2] as const)(
    'measures depth, width and bottom support on level %i',
    (level) => {
      const full = Y + floorDepth(level);
      for (const dx of [-8, 0, 8]) {
        const p = { x: X + dx, y: full };
        expect(collides(level, p)).toBe(false);
        expect(collides(level, { ...p, y: full + 0.1 })).toBe(true);
        const stop = slide(level, { x: p.x, y: 208 }, { x: p.x, y: 345 });
        expect(stop.blocked).toBe(true);
        expect(stop.point.y).toBeCloseTo(full, 4);
      }
      const side = slide(level, { x: X + 32, y: 208 }, { x: X + 32, y: 345 });
      expect(side.point.y).toBeLessThan(full - 10);
      expect(side.blocked).toBe(true);
      expect(collides(level, side.point)).toBe(false);
      const from = contactPoint(level, side.point);
      expect(from.x).toBeGreaterThan(X);
      expect(from.x).toBeLessThanOrEqual(X + opening(level) + 0.1);
    },
  );
  it('stops the closed child against the outer wall even on a long single pointer jump', () => {
    const a = slide(1, START, { x: 540, y: 326 });
    expect(a.blocked).toBe(true);
    expect(a.point.x).toBeLessThan(X);
  });
  it('withdraws a caught shell and allows its true clearance to be recovered', () => {
    const t = centre(liftCap(fresh('owl'), PARK));
    const side = moveToy(t, { x: X + 32, y: t.toy.y }).toy;
    const bad = moveToy(side, { x: X + 32, y: 310 });
    expect(bad.blocked).toBe(true);
    expect(seat(bad.toy).phase).toBe('fit');
    const repaired = centre(bad.toy);
    expect(seat(moveToy(repaired, { x: X, y: 315 }).toy).phase).toBe('align');
  });
  it('seats both actual offsets and accepts either registered face while preserving the previous toy', () => {
    let toy = fresh('fox');
    for (const level of [1, 2] as const) {
      toy = centre(liftCap(toy, PARK));
      const x = X + (level === 1 ? 8 : -8);
      toy = moveToy(toy, { x, y: toy.toy.y }).toy;
      toy = seat(moveToy(toy, { x, y: 335 }).toy);
      expect(toy.phase).toBe('align');
      toy = fitLid(toy);
      expect(toy.phase).toBe('align');
      toy = twistAndSeat(toy, (level === 1 ? 180 : 0) - toy.yaw);
      expect(toy.phase).toBe('closed');
      expect(toy.layers.at(-1)).toEqual({
        level,
        offset: x - X,
        depth: floorDepth(level),
        angle: level === 1 ? 180 : 0,
      });
      if (level === 1) toy = outer(toy);
    }
    expect(toy.layers).toHaveLength(2);
    expect(twist(toy, 39)).toBe(toy);
  });
  it('recognises the seam near both equivalent points around the turn', () => {
    expect(seamError(-179)).toBe(1);
    expect(seamError(355)).toBe(5);
    expect(seamError(80)).toBe(80);
  });
});
