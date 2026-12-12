import { describe, it, expect } from 'vitest';
import {
  fresh,
  tilt,
  corners,
  width,
  height,
  sizes,
  diagonal,
  choose,
  hook,
  pointAt,
  fasten,
  load,
  unhook,
  end,
  type Side,
} from '../../src/ui/infinity-galaxy/folding-market-stalls/frame';
describe('a pinned four-bar market stall', () => {
  it('leans freely with every wooden rail and post staying its real length', () => {
    for (const t of [-36, -24, -8, 0, 8, 24, 36]) {
      const c = corners(t);
      expect(
        Math.hypot(c.topLeft.x - c.left.x, c.topLeft.y - c.left.y),
      ).toBeCloseTo(height);
      expect(c.topRight.x - c.topLeft.x).toBeCloseTo(width);
    }
  });
  it('does not pin a rod across a gap, and an unbraced load folds the frame', () => {
    let s = hook(choose(tilt(fresh(0), 24), 0));
    s = pointAt(s, diagonal(s).b);
    expect(fasten(s).locked).toBe(false);
    expect(load(s).theta).toBe(36);
  });
  it('fixes either diagonal only when both real holes coincide', () => {
    for (const side of [0, 1] as Side[])
      for (const size of [0, 1, 2] as const) {
        const want = (size - 1) * 24 * (side ? -1 : 1);
        let s = hook(choose(tilt(fresh(side), want + 1), size, side));
        s = fasten(pointAt(s, diagonal(s).b));
        expect(s.locked).toBe(true);
        expect(s.theta).toBeCloseTo(want);
        expect(diagonal(s).length).toBeCloseTo(sizes[size]);
        expect(end(s).x).toBeCloseTo(diagonal(s).b.x);
        expect(end(s).y).toBeCloseTo(diagonal(s).b.y);
        expect(load(tilt(s, -35)).theta).toBeCloseTo(want);
        expect(tilt(unhook(s), -11).theta).toBe(-11);
      }
  });
});
