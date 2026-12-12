import { expect, it } from 'vitest';
import {
  layTable,
  serve,
  undoServing,
} from '../../src/ui/infinity-galaxy/berry-supper/servings';
it('can give the golden berry to either guest by changing an earlier helping', () => {
  const start = layTable(5);
  const rabbit = serve(serve(serve(start, 2), 1), 2);
  const robin = serve(serve(serve(serve(start, 1), 2), 1), 1);
  for (const t of [rabbit, robin]) expect(t.remaining).toBe(0);
  expect(rabbit.servings.at(-1)?.guest).toBe('rabbit');
  expect(robin.servings.at(-1)?.guest).toBe('robin');
});
it('preserves the full trail on an oversize helping and recovers a previous turn', () => {
  const first = serve(layTable(3), 2);
  expect(serve(first, 2)).toBe(first);
  expect(undoServing(serve(first, 1))).toEqual(first);
});
