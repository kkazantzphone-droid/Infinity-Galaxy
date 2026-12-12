import { describe, expect, it } from 'vitest';
import {
  earth,
  illuminated,
  litOutline,
  moonPosition,
  opening,
  orbitRadius,
  positionAngle,
  presentMoon,
  turn,
} from '../../src/ui/infinity-galaxy/pocket-planetarium/moon';

describe('the pocket planetarium', () => {
  it('keeps the orbit circular and maps every drag back to the original angle', () => {
    for (let angle = 0; angle < 360; angle += 2.5) {
      const { x, y } = moonPosition(angle);
      expect(Math.hypot(x - earth.x, y - earth.y)).toBeCloseTo(orbitRadius, 8);
      expect(positionAngle(x, y)).toBeCloseTo(angle, 8);
    }
    expect(turn(opening, -15).angle).toBe(345);
    expect(turn(opening, 375).angle).toBe(15);
  });
  it('shows the projection of the lit hemisphere at new, quarter, gibbous and full Moon', () => {
    for (const [angle, fraction] of [
      [0, 0],
      [60, 0.25],
      [90, 0.5],
      [120, 0.75],
      [180, 1],
      [270, 0.5],
      [300, 0.25],
    ] as const) {
      expect(illuminated(angle)).toBeCloseTo(fraction);
    }
    expect(litOutline(0, 20)).toBe('');
    expect(litOutline(90, 20)).toMatch(/Z$/);
    expect(litOutline(180, 20)).toContain('0 0 1 0 -20');
  });
  it('retains the views actually chosen for both owlets and the sky, including a dark sky', () => {
    const miss = presentMoon(opening);
    expect(miss.missed).toBe(true);
    expect(miss.keepsakes).toEqual([]);
    for (const [first, second, personal] of [
      [46, 283, 0],
      [74, 255, 162.5],
      [59, 275, 325],
    ] as const) {
      const firstGift = presentMoon(turn(miss, first));
      expect(firstGift.keepsakes).toEqual([first]);
      expect(presentMoon(firstGift).keepsakes).toEqual([first]);
      const secondGift = presentMoon(turn(firstGift, second));
      const night = presentMoon(turn(secondGift, personal));
      expect(night).toEqual({
        angle: personal,
        keepsakes: [first, second],
        finished: true,
        missed: false,
      });
      expect(turn(night, 90)).toBe(night);
      expect(presentMoon(night)).toBe(night);
    }
  });
});
