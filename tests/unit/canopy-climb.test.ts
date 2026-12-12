import { describe, it, expect } from 'vitest';
import {
  beginning,
  grasp,
  grip,
  length,
  picturedMove,
  reach,
  shoulders,
  wrist,
} from '../../src/ui/infinity-galaxy/canopy-climb/climbing';
describe('a sloth crossing the canopy', () => {
  it('keeps its supporting hand hooked and can choose either orchid', () => {
    for (const [stops, flower] of [
      [[2, 4, 6, 8, 10], 'pink'],
      [[3, 5, 7, 9, 10], 'gold'],
    ] as const) {
      let s = beginning();
      for (const id of stops) {
        const { next } = grasp(s, id);
        expect(next).not.toBe(s);
        expect(
          Number(s.holds.left === next.holds.left) +
            Number(s.holds.right === next.holds.right),
        ).toBe(1);
        expect(
          length(grip(next.holds.left), grip(next.holds.right)),
        ).toBeLessThanOrEqual(reach);
        s = next;
      }
      expect(s.orchid).toBe(flower);
      expect(s.resting).toBe(true);
    }
  });
  it('respects the supporting grip when the child moves a particular paw', () => {
    const initial = beginning();
    expect(grasp(initial, 10).next).toBe(initial);
    expect(grasp(initial, 3, 'right').result).toBe('far');
    expect(grasp(initial, 3, 'left').next.holds).toEqual({ left: 3, right: 1 });
    const anchor = grip(0),
      tip = wrist(anchor, grip(9));
    expect(length(anchor, tip)).toBeCloseTo(reach, 8);
    expect(wrist(anchor, grip(2))).toEqual(grip(2));
  });
  it('holds its weight within both arms even along a diagonal', () => {
    for (let i = 0; i < 11; i++)
      for (let j = i + 1; j < 11; j++) {
        const a = grip(i),
          b = grip(j);
        if (length(a, b) > reach) continue;
        const body = shoulders(a, b);
        expect(length(a, body)).toBeLessThanOrEqual(reach / 2 + 1e-8);
        expect(length(b, body)).toBeLessThanOrEqual(reach / 2 + 1e-8);
      }
  });
  it('shows a real reachable branch and remembers an orchid after backtracking', () => {
    let s = beginning();
    const picture = picturedMove(s);
    expect(picture).not.toBeNull();
    if (!picture) throw Error('Missing first picture');
    expect(grasp(s, picture.id, picture.hand).result).toBe('reach');
    for (const id of [3, 5, 7, 9, 7]) s = grasp(s, id).next;
    expect(s.orchid).toBe('gold');
    expect(s.resting).toBe(false);
  });
});
