import { describe, it, expect } from 'vitest';
import {
  AREA,
  BOARD,
  HALF,
  OPEN,
  R,
  TRAVEL,
  WEIGHT,
  aim,
  fitsSign,
  fresh,
  lift,
  move,
  peel,
  ready,
  surface,
  target,
  visibleTiles,
  type Table,
} from '../../src/ui/infinity-galaxy/suction-signs/seal';
function present<T>(value: T | null | undefined): T {
  if (value == null)
    throw new Error(
      'Expected the model to contain the tested tile or attached load.',
    );
  return value;
}
describe('Bodil’s suction cup', () => {
  it('the whole rim must fit continuous enamel, including its off-centre groove', () => {
    const t = fresh(),
      tile = present(t.tiles[0]);
    for (const [x, kind] of [
      [-25, 'smooth'],
      [-26, 'edge'],
      [0, 'smooth'],
      [2.4, 'smooth'],
      [2.6, 'groove'],
      [24, 'groove'],
      [45, 'edge'],
      [46, 'wood'],
    ] as const) {
      expect(surface(move(t, { x: tile.x + x, y: tile.y })).kind).toBe(kind);
    }
    expect(
      surface(move(t, { x: tile.x - 13, y: tile.y + HALF - R + 0.1 })).kind,
    ).toBe('edge');
  });
  it('a higher tile edge breaks an otherwise good seal', () => {
    const t = fresh(),
      tile = present(t.tiles[0]),
      cup = t.cup;
    const raised = {
      ...present(t.tiles[1]),
      x: cup.x + HALF + R - 1,
      y: cup.y,
    };
    const v = { ...t, tiles: [tile, raised] };
    expect(surface(v).kind).toBe('edge');
    expect(lift(v, TRAVEL).table).toBe(v);
  });
  it('atmospheric pressure outside the compressed chamber supports the actual tile load', () => {
    for (const id of ['duck', 'sun', 'apple', 'leaf'] as const) {
      const t = aim(fresh(), id),
        d = (OPEN * WEIGHT[id]) / AREA;
      expect(lift(t, d - 0.01).result).toBe('weak');
      for (const depth of [d + 0.01, 16, TRAVEL]) {
        const load = present(lift(t, depth).table.load);
        expect(load.id).toBe(id);
        expect(load.trapped).toBeCloseTo(OPEN - depth);
        expect(load.height * load.pressure).toBeCloseTo(load.trapped);
        expect((1 - load.pressure) * AREA).toBeCloseTo(WEIGHT[id]);
        expect(load.height).toBeGreaterThan(load.trapped);
        expect(load.height).toBeLessThan(OPEN);
      }
    }
  });
  it('a leaking footprint cannot lift even after the deepest press', () => {
    const t = move(fresh(), { x: 189, y: 331 });
    expect(lift(t, 99)).toEqual({ table: t, result: 'leak' });
  });
  it('carrying preserves the actual contact offset and only raises the lifted tile in the paint order', () => {
    const t = fresh(),
      v = lift(t, 18).table,
      w = move(v, { x: 323, y: 144 }),
      p = present(w.tiles.at(-1));
    expect(p).toEqual({ id: 'duck', x: 336, y: 144 });
    expect(w.load?.offset).toEqual({ x: 13, y: 0 });
    expect(w.tiles.slice(0, -1)).toEqual(t.tiles.slice(1));
    expect(visibleTiles(w)).toEqual([]);
    expect(visibleTiles(peel(w))).toEqual([p]);
    expect(peel(w).cup).toEqual(w.cup);
  });
  it('readiness requires two distinguishable pictures and permits moving an earned tile again', () => {
    let t = fresh();
    for (const id of ['leaf', 'apple'] as const)
      t = peel(target(lift(aim(t, id), 20).table));
    expect(ready(t)).toBe(true);
    expect(visibleTiles(t).map((p) => p.id)).toEqual(['leaf', 'apple']);
    const carry = lift(aim(t, 'leaf'), 20).table;
    expect(carry.load?.id).toBe('leaf');
    expect(ready(carry)).toBe(false);
    const stack = peel(move(carry, { x: 465 - 13, y: 156 }));
    expect(ready(stack)).toBe(false);
    expect(stack.tiles.at(-1)?.id).toBe('leaf');
  });
  it('a misplaced tile can be lifted from the bench; placed tiles must fit all four frame edges', () => {
    expect(fitsSign({ x: BOARD.left + HALF - 0.1, y: BOARD.top + HALF })).toBe(
      false,
    );
    const t = peel(move(lift(fresh(), 20).table, { x: 220, y: 170 }));
    expect(visibleTiles(t)).toHaveLength(0);
    expect(lift(aim(t, 'duck'), 20).result).toBe('carry');
  });
  it('bounds retain the whole tile at every extreme of an off-centre carry', () => {
    let t: Table = lift(fresh(), 20).table;
    for (const p of [
      { x: -50, y: -40 },
      { x: 900, y: 900 },
    ]) {
      t = move(t, p);
      const tile = present(t.tiles.at(-1));
      expect(tile.x).toBeGreaterThanOrEqual(HALF);
      expect(tile.x).toBeLessThanOrEqual(600 - HALF);
      expect(tile.y).toBeLessThanOrEqual(400 - HALF);
    }
  });
});
