import { describe, it, expect } from 'vitest';
import {
  drop,
  lift,
  level,
  type Pitcher,
} from '../../src/ui/infinity-galaxy/pebble-spring/pitcher';
const narrow: Pitcher = { baseArea: 2, rim: 8, water: 10, bed: [] };
describe('Crow’s Pebble Spring', () => {
  it('the same stone raises a narrow surface twice as far', () => {
    const wide = { ...narrow, baseArea: 4, water: 20 };
    expect(level(drop(narrow, 4)) - level(narrow)).toBe(2);
    expect(level(drop(wide, 4)) - level(wide)).toBe(1);
  });
  it('a small pair can displace the same volume as one large stone', () => {
    expect(level(drop(drop(narrow, 1), 2))).toBe(level(drop(narrow, 3)));
  });
  it('a lifted stone comes back dry and spilled water stays out', () => {
    const full = drop(drop(narrow, 4), 3);
    expect(level(full)).toBe(8);
    expect(full.water).toBe(9);
    expect(level(lift(full, 3))).toBe(6.5);
    expect(drop(full, 4)).toBe(full);
  });
});
