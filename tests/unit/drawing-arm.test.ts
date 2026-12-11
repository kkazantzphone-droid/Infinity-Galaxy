import { describe, it, expect } from 'vitest';
import {
  pose,
  type Point,
} from '../../src/ui/infinity-galaxy/drawing-arm/linkage';
const length = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
describe('Linnea’s drawing arm', () => {
  it.each([1.5, 2] as const)(
    'keeps the bars rigid and copies a freehand curve at %s times its size',
    (ratio) => {
      for (const point of [
        { x: 6, y: 3 },
        { x: 8, y: 5 },
        { x: 8, y: 1 },
        { x: 9, y: -2 },
        { x: 6, y: 3 },
      ]) {
        const p = pose(point, ratio);
        if (!p) throw Error('reachable point');
        expect(length(p.elbow, point)).toBeCloseTo(12);
        expect(length(p.railPin, p.nib)).toBeCloseTo(12 * ratio);
        expect(length(p.farJoint, p.nib)).toBeCloseTo(12 * (ratio - 1));
        expect(p.nib.x).toBeCloseTo(point.x * ratio);
        expect(p.nib.y).toBeCloseTo(point.y * ratio);
      }
    },
  );
  it('reaches full extension and safely declines unreachable and singular poses', () => {
    expect(pose({ x: 24, y: 0 }, 2)?.nib).toEqual({ x: 48, y: 0 });
    expect(pose({ x: 25, y: 0 }, 2)).toBeNull();
    expect(pose({ x: 0, y: 0 }, 1.5)).toBeNull();
  });
});
