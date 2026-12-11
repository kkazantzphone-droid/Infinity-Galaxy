import { expect, it } from 'vitest';
import {
  torque,
  startingHooks,
} from '../../src/ui/infinity-galaxy/star-mobile/balance';
it('both mobiles offer two real equilibrium configurations and opposite starting tilts', () => {
  for (const stage of [0, 1]) {
    const solutions = [];
    for (let left = 1; left <= 4; left++)
      for (let right = 1; right <= 4; right++) {
        if (torque(stage, [left, right]) === 0) solutions.push([left, right]);
      }
    expect(solutions).toEqual(
      stage === 0
        ? [
            [1, 2],
            [2, 4],
          ]
        : [
            [2, 1],
            [4, 2],
          ],
    );
  }
  expect(torque(0, startingHooks)).toBe(-torque(1, startingHooks));
});
