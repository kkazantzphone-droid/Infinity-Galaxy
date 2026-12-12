import { describe, expect, it } from 'vitest';
import {
  fly,
  gateHeight,
  gateRadius,
  gateX,
  heightAt,
  openingTrim,
  tracePath,
} from '../../src/ui/infinity-galaxy/glider-fair/flight';
describe('trimming the meadow glider', () => {
  it('lands a nose-heavy glider low and stalls one trimmed sharply upward', () => {
    const dive = fly(openingTrim),
      stall = fly({ clip: 2, tail: 1 });
    expect(dive.gate).toBeNull();
    expect(dive.stalled).toBe(false);
    expect(heightAt(dive.path, gateX)).toBeLessThan(
      gateHeight.flower - gateRadius,
    );
    expect(stall.gate).toBeNull();
    expect(stall.stalled).toBe(true);
    expect(Math.max(...stall.path.map((p) => p.height))).toBeGreaterThan(1);
    expect(heightAt(stall.path, gateX)).toBeNull();
  });
  it('scores only actual intersections and gives each ribbon more than one successful trim', () => {
    const hits = { flower: 0, star: 0 },
      traces = new Set<string>();
    for (let clip = -2; clip <= 2; clip++)
      for (let tail = -1; tail <= 1; tail++) {
        const flight = fly({ clip, tail }),
          h = heightAt(flight.path, gateX);
        traces.add(tracePath(flight));
        expect(
          flight.path.every(
            (p, i) =>
              Number.isFinite(p.height) &&
              p.height >= 0 &&
              p.x > (flight.path[i - 1]?.x ?? -Infinity),
          ),
        ).toBe(true);
        const expected =
          (['flower', 'star'] as const).find(
            (g) => h !== null && Math.abs(gateHeight[g] - h) <= gateRadius,
          ) ?? null;
        expect(flight.gate).toBe(expected);
        if (expected) hits[expected]++;
      }
    expect(traces.size).toBe(15);
    expect(hits.flower).toBeGreaterThan(1);
    expect(hits.star).toBeGreaterThan(1);
  });
  it('keeps the original trim and flight trace when the next glider is adjusted', () => {
    const trim = { clip: -1, tail: 0 },
      flower = fly(trim);
    trim.tail = 1;
    const star = fly(trim);
    expect(flower.gate).toBe('flower');
    expect(star.gate).toBe('star');
    expect(flower.trim).toEqual({ clip: -1, tail: 0 });
    expect(tracePath(flower)).not.toBe(tracePath(star));
  });
});
