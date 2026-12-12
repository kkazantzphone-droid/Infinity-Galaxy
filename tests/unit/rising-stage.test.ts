import { describe, it, expect } from 'vitest';
import {
  fit,
  height,
  push,
  resting,
} from '../../src/ui/infinity-galaxy/rising-stage/hydraulics';
describe('Tilda’s rising stage', () => {
  it('the same displaced water lifts a wide piston a shorter distance', () => {
    const narrow = push(resting(1), 3, 2, 1),
      wide = push(resting(3), 3, 2, 1);
    expect(height(narrow)).toBe(3);
    expect(height(wide)).toBe(1);
    expect(wide.area * height(wide)).toBe(narrow.area * height(narrow));
  });
  it('a heavier puppet stalls a narrow cylinder and rises on a wider one', () => {
    const small = resting(2);
    expect(push(small, 3, 2, 5)).toBe(small);
    expect(height(push(fit(small, 3), 3, 2, 5))).toBe(1);
  });
  it('limits the travel of both pistons and returns exactly to the stops', () => {
    expect(height(push(resting(1), 9, 2, 1))).toBe(4);
    const wide = push(resting(3), 9, 2, 5);
    expect(wide.stroke).toBe(6);
    expect(height(wide)).toBe(2);
    expect(push(wide, -9, 0, 5)).toEqual(resting(3));
  });
  it('changes the stage cylinder only at rest', () => {
    const raised = push(resting(), 2, 2, 1);
    expect(fit(raised, 3)).toBe(raised);
    expect(fit(push(raised, -2, 0, 1), 3)).toEqual(resting(3));
  });
});
