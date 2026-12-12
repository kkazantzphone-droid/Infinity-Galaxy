import { describe, expect, it } from 'vitest';
import {
  driveAngle,
  driveCount,
  mechanism,
  slotStart,
  slotEnd,
} from '../../src/ui/infinity-galaxy/firefly-counter/movement';

describe('the firefly counter carry peg', () => {
  it('comes to each flash notch in both gearings', () => {
    for (const size of [3, 5] as const) {
      for (let tenth = 0; tenth <= 10 * (5 * size - 1); tenth++) {
        const value = tenth / 10;
        expect(driveCount(driveAngle(value, size), size)).toBeCloseTo(value, 8);
      }
    }
  });
  it('dwells between carries and follows the same open slot throughout a carry or borrow', () => {
    for (let group = 0; group < 4; group++) {
      const start = group * 360;
      for (let a = 0; a < 252; a += 6)
        expect(mechanism(start + a).output).toBeCloseTo(-72 * group, 10);
      const points = Array.from({ length: 109 }, (_, i) => start + 252 + i);
      for (const path of [points, points.toReversed()])
        for (const angle of path) {
          const m = mechanism(angle);
          const radians = ((216 + group * 72 + m.output) * Math.PI) / 180;
          const x = m.pinX - 120,
            y = m.pinY - 63;
          expect(x * Math.sin(radians) - y * Math.cos(radians)).toBeCloseTo(
            0,
            8,
          );
          const distance = x * Math.cos(radians) + y * Math.sin(radians);
          expect(distance).toBeGreaterThanOrEqual(slotStart - 1e-8);
          expect(distance).toBeLessThanOrEqual(slotEnd + 1e-8);
        }
      expect(mechanism(start + 360).output).toBe(-72 * (group + 1));
    }
  });
});
