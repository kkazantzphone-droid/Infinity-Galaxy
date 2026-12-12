import { expect, it } from 'vitest';
import {
  stations,
  travel,
} from '../../src/ui/infinity-galaxy/ribbon-trails/trail';
import type { Ribbon } from '../../src/ui/infinity-galaxy/ribbon-trails/trail';
for (const ribbon of [
  'ring',
  'half-twist',
] as const satisfies readonly Ribbon[]) {
  it(
    'traces every reachable face and reverses every step on a ' + ribbon,
    () => {
      const start = { station: 0, reverse: false };
      let spot = start;
      const visited = new Set<string>();
      const length = stations * (ribbon === 'ring' ? 1 : 2);
      for (let i = 0; i < length; i++) {
        visited.add(JSON.stringify(spot));
        const next = travel(spot, ribbon, 1);
        expect(travel(next, ribbon, -1)).toEqual(spot);
        spot = next;
      }
      expect(visited.size).toBe(length);
      expect(spot).toEqual(start);
    },
  );
}
