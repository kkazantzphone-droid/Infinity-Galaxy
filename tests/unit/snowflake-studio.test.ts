import { it, expect } from 'vitest';
import {
  blank,
  punch,
  unfolded,
  type Cut,
} from '../../src/ui/infinity-galaxy/snowflake-studio/paper';
it('unfolds an interior punch twelve times and a crease punch six times', () => {
  const middle: Cut = { shape: 'circle', angle: 15, radius: 55 };
  const first = punch(blank, middle);
  expect(unfolded(first)).toHaveLength(12);
  for (const angle of [0, 30]) {
    const cuts = punch(first, { shape: 'diamond', angle, radius: 80 });
    const diamonds = unfolded(cuts).filter((c) => c.shape === 'diamond');
    expect(diamonds.map((c) => c.angle).sort((a, b) => a - b)).toEqual(
      [0, 60, 120, 180, 240, 300].map((n) => n + angle),
    );
    expect(diamonds.every((c) => c.radius === 80)).toBe(true);
  }
  expect(punch(first, { ...middle, shape: 'diamond' })).toBe(first);
  expect(punch(first, { ...middle, radius: 0 })).toBe(first);
  expect(blank).toEqual([]);
});
