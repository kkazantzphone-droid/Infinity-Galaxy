import { describe, expect, it } from 'vitest';
import {
  moonMothMarks,
  placeWingMark,
  reflectedWingSquare,
} from '../../src/domain/infinity-galaxy/moon-moth';

describe('the moon moth’s reflected wings', () => {
  it('reflects independent rows across the wing axis', () => {
    expect(Array.from({ length: 9 }, (_, i) => reflectedWingSquare(i))).toEqual(
      [2, 1, 0, 5, 4, 3, 8, 7, 6],
    );
  });

  it('accepts only the matching position for each visible mark and finishes once', () => {
    const targets = [2, 3, 7];
    expect(moonMothMarks).toHaveLength(targets.length);
    targets.forEach((target, stage) => {
      for (let square = 0; square < 9; square++) {
        expect(placeWingMark(stage, square)).toBe(
          square === target ? stage + 1 : stage,
        );
      }
    });
    expect(placeWingMark(3, 7)).toBe(3);
  });
});
