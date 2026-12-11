import { expect, it } from 'vitest';
import {
  capacity,
  hint,
  pour,
  thirst,
  vessels,
} from '../../src/ui/infinity-galaxy/dew-garden/water';
import type { Amounts } from '../../src/ui/infinity-galaxy/dew-garden/water';
it('conserves water on every transfer and gives a finishing route from every legal fill', () => {
  for (let mask = 0; mask < 7; mask++) {
    const used = vessels.reduce<number>(
      (sum, id) => sum + (mask & (1 << id) ? thirst[id] : 0),
      0,
    );
    for (let a = 0; a <= 5; a++)
      for (let b = 0; b <= 3; b++) {
        const c = 5 - used - a - b;
        if (c < 0 || c > 2) continue;
        let amounts: Amounts = [a, b, c];
        for (const from of vessels)
          for (const to of vessels) {
            const next = pour(amounts, from, to);
            expect(next.reduce((sum, n) => sum + n, used)).toBe(5);
            expect(
              next.every((n, i) => n >= 0 && n <= Number(capacity[i])),
            ).toBe(true);
          }
        let beds = mask;
        for (let i = 0; i < 30 && beds !== 7; i++) {
          const action = hint(amounts, beds);
          if (!action)
            throw new Error('No safe route from ' + amounts.join(','));
          if (action.bed) {
            expect(amounts[action.from]).toBe(thirst[action.to]);
            const next: [number, number, number] = [...amounts];
            next[action.from] = 0;
            amounts = next;
            beds |= 1 << action.to;
          } else amounts = pour(amounts, action.from, action.to);
        }
        expect(beds).toBe(7);
      }
  }
});
