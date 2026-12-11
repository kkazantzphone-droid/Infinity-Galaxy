import { describe, it, expect } from 'vitest';
import {
  cycle,
  frame,
  initial,
  jump,
  keep,
  legal,
  nearestPad,
  pads,
  pick,
  ready,
  seats,
  start,
  undo,
  watch,
  type JumpGame,
  type Pond,
} from '../../src/ui/infinity-galaxy/leapfrog-picnic/jumps';
function play(s: JumpGame, route: number[][]) {
  return route.reduce(
    (game, [from, to]) => jump(game, from ?? -1, to ?? -1),
    s,
  );
}
function branches(s: JumpGame): JumpGame[] {
  const options = legal(s.pond, seats(s.pond, s.hops));
  if (!options.length) return [s];
  return options.flatMap((m) => branches(jump(s, m.from, m.to)));
}
describe('Gus and the jumping frogs', () => {
  it.each([0, 1] as Pond[])(
    'has two different landing pads and four complete paths for pond %s',
    (pond) => {
      const results = branches(start(pond)).filter(ready);
      expect(results).toHaveLength(4);
      expect(new Set(results.map((s) => s.hops.at(-1)?.to)).size).toBe(2);
      for (const s of results) {
        const swimmers = s.hops.map((m) => m.guest),
          left = seats(pond, s.hops).filter((f) => f >= 0);
        expect(left).toHaveLength(1);
        expect(new Set([...swimmers, ...left]).size).toBe(swimmers.length + 1);
      }
    },
  );
  it('requires an occupied neighbour, an empty landing and a straight line', () => {
    const s = start(),
      moves = legal(0, initial(0));
    expect(moves.map((m) => [m.from, m.over, m.to])).toEqual([
      [6, 4, 1],
      [7, 5, 2],
    ]);
    for (const [a, b] of [
      [6, 4],
      [6, 2],
      [4, 7],
      [6, 6],
    ]) {
      const miss = jump(s, a ?? 0, b ?? 0);
      expect(miss.hops).toBe(s.hops);
      expect(miss.note).toBe('short');
    }
    expect(jump(s, 6, -1).note).toBe('water');
    expect(keep(s)).toBe(s);
    const first = jump(s, 6, 1);
    expect(seats(0, first.hops)[1]).toBe(initial(0)[6]);
    expect(first.hops[0]?.guest).toBe(initial(0)[4]);
    expect(seats(0, first.hops)[4]).toBe(-1);
    expect(seats(0, undo(first).hops)).toEqual(initial(0));
  });
  it('reverses an actual dead end and preserves both personal records', () => {
    const one = play(start(), [
        [6, 1],
        [7, 2],
        [1, 3],
      ]),
      two = keep(one);
    const dead = play(two, [
      [6, 8],
      [8, 1],
    ]);
    expect(dead.note).toBe('rest');
    expect(legal(1, seats(1, dead.hops))).toEqual([]);
    const back = undo(dead);
    expect(back.hops).toHaveLength(1);
    expect(back.chosen).toBe(8);
    expect(back.target).toBe(1);
    const end = keep(
      play(back, [
        [5, 3],
        [0, 7],
        [7, 9],
      ]),
    );
    expect(end.phase).toBe('picnic');
    expect(end.kept[0]?.hops).toEqual(one.hops);
    const first = frame(watch(end, 0), 2);
    expect(first.frame).toBe(2);
    expect(seats(0, first.kept[0]?.hops ?? [], first.frame)).toEqual(
      seats(0, one.hops.slice(0, 2)),
    );
    expect(frame(first, 100).frame).toBe(3);
    expect(frame(first, -5).frame).toBe(0);
    expect(watch(first, 1).frame).toBe(0);
    expect(watch(first, null).kept).toEqual(end.kept);
  });
  it('identifies generous pictured pad centres, not the water between them', () => {
    for (const page of [0, 1] as Pond[])
      pads(page).forEach((p, i) => {
        expect(nearestPad(page, p)).toBe(i);
        expect(nearestPad(page, { x: p.x + 24, y: p.y - 20 })).toBe(i);
      });
    expect(nearestPad(0, { x: 160, y: 89 })).toBe(-1);
    expect(nearestPad(0, { x: 520, y: 350 })).toBe(-1);
    const s = start(),
      other = cycle(s, 'frog');
    expect(other.chosen).not.toBe(s.chosen);
    expect(cycle(other, 'frog').chosen).toBe(s.chosen);
    expect(pick(s, 4).target).toBe(-1);
  });
});
