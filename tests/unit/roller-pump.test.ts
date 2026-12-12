import { expect, it } from 'vitest';
import { prime, turn } from '../../src/ui/infinity-galaxy/roller-pump/pump';
it('primes the empty tube before the first full pocket reaches the vase', () => {
  let p = prime();
  for (let i = 0; i < 3; i++) p = turn(p, 1);
  expect(p.tube).toEqual([true, true, true]);
  expect(p.vase).toBe(0);
  p = turn(p, 1);
  expect(p.vase).toBe(1);
  expect(turn(p, -1)).toEqual({
    jug: 9,
    tube: [true, true, true],
    vase: 0,
    phase: 0,
  });
});
it('conserves water when either open end runs dry and when the rotor reverses', () => {
  let p = prime();
  for (const direction of [1, -1, 1] as const) {
    for (let i = 0; i < 22; i++) {
      p = turn(p, direction);
      expect(p.jug + p.vase + p.tube.filter(Boolean).length).toBe(12);
      expect(Math.min(p.jug, p.vase)).toBeGreaterThanOrEqual(0);
    }
  }
});
