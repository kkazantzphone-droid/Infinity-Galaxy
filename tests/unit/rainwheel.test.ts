import { describe, expect, it } from 'vitest';
import {
  guideWater,
  gutterSegment,
  opening,
  spout,
  waterRoute,
} from '../../src/ui/infinity-galaxy/rainwheel/water';

describe('the dormouse’s rainwheel', () => {
  it('lets the first drop miss, then follows the tipped bottom gutter to the wheel', () => {
    const miss = waterRoute(opening);
    expect(miss.cue).toBe('lower');
    expect(miss.points[0]).toEqual(spout(1));
    expect(miss.points.slice(-2)).toEqual([
      gutterSegment('lower', 'right').right,
      { x: 455, y: 342 },
    ]);
    const falling = guideWater(opening, 'release');
    expect(guideWater(falling, 'lower')).toBe(falling);
    const puddle = guideWater(falling, 'arrive');
    expect(puddle.phase).toBe('puddle');
    expect(guideWater(puddle, 'finish')).toBe(puddle);
    const tilted = guideWater(puddle, 'lower');
    expect(guideWater(tilted, 'lower')).toEqual(opening);
    expect(waterRoute(tilted).points.slice(-2)).toEqual([
      gutterSegment('lower', 'left').left,
      { x: 268, y: 282 },
    ]);
    expect(waterRoute(tilted).cue).toBe('release');
    expect(guideWater(tilted, 'arrive')).toBe(tilted);
    const wheel = guideWater(guideWater(tilted, 'release'), 'arrive');
    expect(wheel.phase).toBe('wheel');
    expect(guideWater(wheel, 'finish')).toEqual({ ...tilted, round: 2 });
  });

  it('uses the second spout and both slopes, and opens the pond only after both wheels turn', () => {
    const second = { ...opening, round: 2 as const, lower: 'left' as const };
    const missUpper = waterRoute(second);
    expect(missUpper.cue).toBe('upper');
    expect(missUpper.points.slice(-2)).toEqual([
      gutterSegment('upper', 'left').left,
      { x: 140, y: 342 },
    ]);
    const both = guideWater(second, 'upper');
    const missLower = waterRoute(guideWater(both, 'lower'));
    expect(missLower.cue).toBe('lower');
    expect(missLower.points.at(-1)).toEqual({ x: 455, y: 342 });
    const { points, cue } = waterRoute(both);
    expect(cue).toBe('release');
    expect(points.map((point) => point.x)).toEqual([
      220, 220, 325, 325, 268, 268,
    ]);
    expect(points.map((point) => point.y)).toEqual(
      points.map((point) => point.y).toSorted((a, b) => a - b),
    );
    const wheel = guideWater(guideWater(both, 'release'), 'arrive');
    expect(wheel.phase).toBe('wheel');
    const pond = guideWater(wheel, 'finish');
    expect(pond.phase).toBe('pond');
    expect(guideWater(pond, 'upper')).toBe(pond);
    expect(guideWater(pond, 'replay')).toBe(opening);
  });
});
