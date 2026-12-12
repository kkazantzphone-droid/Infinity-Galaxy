import { describe, expect, it } from 'vitest';
import {
  atRest,
  moveLever,
} from '../../src/ui/infinity-galaxy/ticket-press/ratchet';

const stroke = (...points: number[]) => points.reduce(moveLever, atRest);

describe('the parade ribbon press', () => {
  it('lets a child try short strokes without spending ribbon', () => {
    expect(stroke(3, 0, 3, 0)).toEqual(atRest);
  });
  it('holds every crossed tooth and releases only the unfinished part', () => {
    expect(stroke(10, 0)).toEqual({ lever: 0, wheel: 8 });
    expect(stroke(10, 0, 4, 0).wheel).toBe(12);
  });
  it('takes up slack when the child reverses partway back', () => {
    expect(stroke(4, 2, 4).wheel).toBe(4);
    expect(stroke(4, 2, 5).wheel).toBe(5);
    expect(stroke(7, 5, 6, 0).wheel).toBe(4);
  });
  it('gives the same result for a single drag and its sampled pointer events', () => {
    expect(stroke(20, -3)).toEqual(
      stroke(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0),
    );
  });
});
