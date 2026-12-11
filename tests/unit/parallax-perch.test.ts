import { describe, expect, it } from 'vitest';
import {
  canMarkView,
  clearings,
  project,
  visibleFraction,
} from '../../src/ui/infinity-galaxy/parallax-perch/view';
describe('Vera’s birdwatching perch', () => {
  const friend = { x: 0, depth: 8, width: 2 };
  it('moves a near post four times as far across the window as the friend', () => {
    const post = { ...friend, depth: 2 };
    expect(project(post, 1).centre - 50).toBe(
      4 * (project(friend, 1).centre - 50),
    );
  });
  it('counts overlapping obstructions once and ignores objects behind the friend', () => {
    const half = { x: -0.25, depth: 4, width: 0.5 };
    expect(
      visibleFraction(friend, [half, half, { ...friend, depth: 12 }], 0),
    ).toBeCloseTo(0.5);
    expect(visibleFraction(friend, [{ ...half, x: 0.25 }, half], 0)).toBe(0);
  });
  it('clips views at the real edges of the window', () => {
    expect(visibleFraction({ x: 10, depth: 12, width: 2 }, [], 0)).toBe(0.5);
    expect(visibleFraction(friend, [], 12)).toBe(0);
  });
  it.each(clearings)(
    'rewards multiple sideways viewpoints after an obscured start',
    (clearing) => {
      expect(canMarkView(clearing, 0)).toBe(false);
      const usable = [
        -3, -2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3,
      ].filter((eye) => canMarkView(clearing, eye));
      expect(usable.length).toBeGreaterThanOrEqual(2);
    },
  );
});
