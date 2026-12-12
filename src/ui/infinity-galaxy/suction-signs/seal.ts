export type TileId = 'duck' | 'sun' | 'apple' | 'leaf';
export type Sign = 'ferry' | 'orchard';
export type Point = { x: number; y: number };
export type Tile = { id: TileId } & Point;
export type Load = {
  id: TileId;
  offset: Point;
  trapped: number;
  height: number;
  pressure: number;
};
export type Table = { tiles: Tile[]; cup: Point; load: Load | null };
export const IDS: TileId[] = ['duck', 'sun', 'apple', 'leaf'];
export const SIGNS: Sign[] = ['ferry', 'orchard'];
export const HALF = 45,
  R = 20,
  OPEN = 32,
  TRAVEL = 22,
  LIFT = 9,
  AREA = Math.PI * R * R;
export const WEIGHT: Record<TileId, number> = {
  duck: 235,
  sun: 285,
  apple: 315,
  leaf: 200,
};
export const BOARD = { left: 268, right: 555, top: 53, bottom: 248 };
export const MARKS: Point[] = [
  { x: 345, y: 147 },
  { x: 465, y: 156 },
  { x: 397, y: 107 },
  { x: 410, y: 197 },
];
export const limit = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
export function fresh(): Table {
  return {
    tiles: IDS.map((id, i) => ({ id, x: 170 + i * 108, y: 331 })),
    cup: { x: 157, y: 331 },
    load: null,
  };
}
export function fitsSign(t: Point) {
  return (
    t.x - HALF >= BOARD.left &&
    t.x + HALF <= BOARD.right &&
    t.y - HALF >= BOARD.top &&
    t.y + HALF <= BOARD.bottom
  );
}
export function visibleTiles(t: Table) {
  return t.tiles.filter((p) => p.id !== t.load?.id && fitsSign(p));
}
export function ready(t: Table) {
  const tiles = visibleTiles(t);
  return (
    !t.load &&
    tiles.some((a, i) =>
      tiles.slice(i + 1).some((b) => Math.hypot(a.x - b.x, a.y - b.y) >= 49),
    )
  );
}
export function tileAt(t: Table, p: Point) {
  return t.tiles.findLastIndex(
    (a) => Math.abs(p.x - a.x) <= HALF && Math.abs(p.y - a.y) <= HALF,
  );
}
export function surface(t: Table) {
  const i = tileAt(t, t.cup),
    tile = t.tiles[i];
  if (!tile) return { kind: 'wood' as const, tile: null };
  const x = t.cup.x - tile.x,
    y = t.cup.y - tile.y;
  // The straight engraved channel runs to both outside edges of the enamel.
  // Wherever it intersects the circular footprint, air can reach the chamber.
  if (Math.max(Math.abs(x), Math.abs(y)) + R > HALF)
    return { kind: 'edge' as const, tile };
  if (Math.abs(x - 24) <= R + 1.5) return { kind: 'groove' as const, tile };
  const ridge = t.tiles
    .slice(i + 1)
    .some(
      (p) =>
        Math.hypot(
          Math.max(0, Math.abs(p.x - t.cup.x) - HALF),
          Math.max(0, Math.abs(p.y - t.cup.y) - HALF),
        ) < R,
    );
  return { kind: ridge ? ('edge' as const) : ('smooth' as const), tile };
}
export function lift(
  t: Table,
  depth: number,
): { table: Table; result: 'carry' | 'leak' | 'weak' } {
  const { kind, tile } = surface(t);
  if (kind !== 'smooth' || !tile) return { table: t, result: 'leak' };
  // Ambient pressure is one. The dome's effective volume scales with height.
  // Trapped air obeys p*h = squeezed height; (1-p)*rim area supports the tile.
  const trapped = OPEN - limit(depth, 0, TRAVEL),
    pressure = 1 - WEIGHT[tile.id] / AREA;
  const height = trapped / pressure;
  if (height > OPEN) return { table: t, result: 'weak' };
  const load: Load = {
    id: tile.id,
    offset: { x: tile.x - t.cup.x, y: tile.y - t.cup.y },
    trapped,
    height,
    pressure,
  };
  return {
    table: {
      ...t,
      load,
      tiles: [...t.tiles.filter((a) => a.id !== tile.id), tile],
    },
    result: 'carry',
  };
}
export function move(t: Table, p: Point): Table {
  const d = t.load?.offset ?? { x: 0, y: 0 };
  const cup = {
    x: limit(p.x, t.load ? HALF - d.x : 26, t.load ? 600 - HALF - d.x : 574),
    y: limit(
      p.y,
      t.load ? Math.max(64, HALF - d.y) : 64,
      t.load ? 400 - HALF - d.y : 365,
    ),
  };
  return {
    ...t,
    cup,
    tiles: t.load
      ? t.tiles.map((a) =>
          a.id === t.load?.id ? { ...a, x: cup.x + d.x, y: cup.y + d.y } : a,
        )
      : t.tiles,
  };
}
export function aim(t: Table, id: TileId) {
  const tile = t.tiles.find((a) => a.id === id);
  return tile && !t.load ? move(t, { x: tile.x - 13, y: tile.y }) : t;
}
export function target(t: Table) {
  if (!t.load) return t;
  const mark = MARKS[visibleTiles(t).length % MARKS.length];
  if (!mark) return t;
  return move(t, { x: mark.x - t.load.offset.x, y: mark.y - t.load.offset.y });
}
export function peel(t: Table): Table {
  return t.load ? { ...t, load: null } : t;
}
export function handle(t: Table, depth = 0): Point {
  return {
    x: t.cup.x,
    y:
      t.cup.y -
      (t.load ? LIFT : 0) -
      (t.load?.height ?? OPEN - limit(depth, 0, TRAVEL)) -
      9,
  };
}
export function tab(t: Table): Point {
  return { x: t.cup.x + 32, y: t.cup.y - (t.load ? LIFT : 0) + 1 };
}
