import { describe, expect, it } from 'vitest';
import {
  initial,
  elevations,
  xs,
  pathAt,
  adjust,
  roll,
  stepFrame,
  trace,
  gravity,
  drag,
  radius,
  type Bed,
  type Sample,
} from '../../src/ui/infinity-galaxy/marble-hills/rolling';
const beds: Bed[] = ['tulip', 'bell'];
describe('Yuki’s real rolling rails', () => {
  it('passes through every independent support with a horizontal tangent', () => {
    const h = adjust(initial('tulip'), 1, 209),
      ys = elevations('tulip', h);
    xs.forEach((x, i) => {
      const a = pathAt(ys, x);
      expect(a.y).toBeCloseTo(ys[i] ?? 0, 9);
      expect(a.slope).toBeCloseTo(0, 9);
    });
    expect(initial('tulip')).toEqual([252, 88, 218]);
    expect(h).toEqual([252, 209, 218]);
    expect(adjust(h, 2, 900)[2]).toBe(274);
    expect(adjust(h, 0, 45)[0]).toBe(88);
  });
  it('keeps the sphere at one radius above the true contact, including on steep sections', () => {
    const ys = elevations('tulip', initial('tulip'));
    for (let x = 61; x < 551; x += 7) {
      const a = pathAt(ys, x),
        b = pathAt(ys, x + 0.0001);
      expect(Math.hypot(a.cx - x, a.cy - a.y)).toBeCloseTo(radius, 8);
      expect(a.cx - x + (a.cy - a.y) * a.slope).toBeCloseTo(0, 8);
      expect(Math.hypot(b.cx - a.cx, b.cy - a.cy) / 0.0001).toBeCloseTo(
        a.metric,
        4,
      );
    }
  });
  it.each(beds)(
    'reverses on the first high %s crest, crosses its own valley again and stops on the return bank',
    (bed) => {
      const t = roll(bed, initial(bed));
      expect(t.result).toBe('return');
      const i = t.turn ?? -1;
      expect(i).toBeGreaterThan(0);
      const peak = t.frames[i],
        end = t.frames.at(-1);
      expect(peak?.speed).toBe(0);
      expect(peak?.x).toBeGreaterThan(177);
      expect(peak?.x).toBeLessThan(300);
      expect(end?.x).toBeLessThan(177);
      expect(end?.speed).toBe(0);
      expect(t.frames[i - 1]?.speed ?? 0).toBeGreaterThan(0);
      expect(t.frames[i + 1]?.speed ?? 0).toBeLessThan(0);
      expect(stepFrame(t, i - 4)).toBe(i);
      expect(stepFrame(t, i)).toBeGreaterThan(i);
    },
  );
  it.each(beds)(
    'arrives at the %s opening through multiple personally shaped passable hills',
    (bed) => {
      const a = roll(bed, adjust(initial(bed), 1, 212)),
        b = roll(bed, [226, 202, 256]);
      for (const trip of [a, b]) {
        expect(trip.result).toBe('cup');
        expect(trip.turn).toBeNull();
        const end = trip.frames.at(-1);
        expect(end?.cx).toBe(554);
        expect(end?.cy).toBe(elevations(bed, trip.heights)[4] - radius);
      }
      expect(trace(a, a.frames.length - 1)).not.toBe(
        trace(b, b.frames.length - 1),
      );
      expect(a.frames.at(-1)?.angle).not.toBe(b.frames.at(-1)?.angle);
    },
  );
  it('conserves gravitational and rolling kinetic energy apart from the stated drag', () => {
    const t = roll('bell', [232, 209, 223]),
      first = t.frames[0];
    if (!first) throw Error('Missing start');
    const energy = (s: Sample) => 0.7 * s.speed ** 2 - gravity * s.cy;
    let loss = 0;
    for (let i = 1; i < t.frames.length; i++) {
      const a = t.frames[i - 1],
        b = t.frames[i];
      if (!a || !b) continue;
      loss += (1.4 * drag * (b.t - a.t) * (a.speed ** 2 + b.speed ** 2)) / 2;
      expect(Math.abs(energy(b) + loss - energy(first))).toBeLessThan(1.7);
      expect(b.angle).toBeCloseTo(((b.distance / radius) * 180) / Math.PI, 8);
    }
  });
});
