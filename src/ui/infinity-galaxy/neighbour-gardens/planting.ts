import type { Flower, GardenMap } from './plan';
export type Point = { x: number; y: number };
export const kinds: Flower[] = ['star', 'bell', 'daisy', 'pearl'];
export const plot = { x: 150, y: 16, w: 106, h: 96 };
export const bloomSize = 83;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export type Placement = { cell: number; root: Point };
export type Garden = {
  plants: (Flower | null)[];
  placements: (Placement | null)[];
};
export const empty = (): Garden => ({ plants: [], placements: [] });
export function cells(map: GardenMap) {
  return map.flatMap((row, r) =>
    row.map((id, c) => ({
      id,
      r,
      c,
      cell: r * 4 + c,
      x: plot.x + c * plot.w,
      y: plot.y + r * plot.h,
    })),
  );
}
export function cellAt(p: Point) {
  const c = Math.floor((p.x - plot.x) / plot.w),
    r = Math.floor((p.y - plot.y) / plot.h);
  return r >= 0 && r < 4 && c >= 0 && c < 4 ? r * 4 + c : null;
}
export function put(
  g: Garden,
  map: GardenMap,
  cell: number,
  k: Flower,
  p?: Point,
): Garden {
  const tile = cells(map)[cell];
  if (!tile) return g;
  const root = {
    x: clamp(p?.x ?? tile.x + plot.w / 2, tile.x + 34, tile.x + plot.w - 34),
    y: clamp(p?.y ?? tile.y + plot.h * 0.78, tile.y + 66, tile.y + plot.h - 9),
  };
  const plants = [...g.plants],
    placements = [...g.placements];
  plants[tile.id] = k;
  placements[tile.id] = { cell, root };
  return { plants, placements };
}
const pollen: Record<Flower, Point> = {
  star: { x: 135, y: 87 },
  bell: { x: 178, y: 128 },
  daisy: { x: 132, y: 84 },
  pearl: { x: 129, y: 54 },
};
export function flowers(map: GardenMap, g: Garden) {
  return cells(map).flatMap((t) => {
    const k = g.plants[t.id];
    if (!k) return [];
    const anchor = g.placements[t.id];
    const root =
      anchor?.cell === t.cell
        ? anchor.root
        : {
            x: t.x + plot.w * (0.47 + ((t.cell * 11) % 7) * 0.012),
            y: t.y + plot.h * (0.77 + (t.cell % 3) * 0.035),
          };
    const head = {
      x: root.x + ((pollen[k].x - 128) * bloomSize) / 256,
      y: root.y + ((pollen[k].y - 218) * bloomSize) / 256,
    };
    return [{ ...t, root, kind: k, head }];
  });
}
export type Wall = { a: number; b: number; start: Point; end: Point };
export function walls(map: GardenMap) {
  const list: Wall[] = [];
  for (const t of cells(map)) {
    const { x, y, id, c, r } = t,
      rx = x + plot.w,
      by = y + plot.h;
    if (!c) list.push({ a: id, b: -1, start: { x, y }, end: { x, y: by } });
    if (!r) list.push({ a: id, b: -1, start: { x, y }, end: { x: rx, y } });
    const east = map[r]?.[c + 1] ?? -1,
      south = map[r + 1]?.[c] ?? -1;
    if (east !== id)
      list.push({ a: id, b: east, start: { x: rx, y }, end: { x: rx, y: by } });
    if (south !== id)
      list.push({
        a: id,
        b: south,
        start: { x, y: by },
        end: { x: rx, y: by },
      });
  }
  return list;
}
export function nearest<T extends { head: Point }>(
  all: readonly T[],
  p: Point,
  reach = 50,
) {
  let best: T | undefined,
    smallest = reach;
  for (const f of all) {
    const d = Math.hypot(f.head.x - p.x, f.head.y - p.y);
    if (d <= smallest) {
      best = f;
      smallest = d;
    }
  }
  return best;
}
export const packet = (i: number): Point => ({ x: 191 + i * 106, y: 456 });
export const idleBee = { x: 109, y: 366 };
export function touchingCorners(map: GardenMap) {
  const lines = walls(map);
  const result: { a: number; b: number; point: Point }[] = [];
  for (let r = 1; r < map.length; r++)
    for (let c = 1; c < (map[r]?.length ?? 0); c++) {
      const rows = map[r - 1] ?? [],
        below = map[r] ?? [];
      for (const [a, b] of [
        [rows[c - 1], below[c]],
        [rows[c], below[c - 1]],
      ]) {
        if (
          a !== undefined &&
          b !== undefined &&
          a !== b &&
          !lines.some(
            (w) => (w.a === a && w.b === b) || (w.b === a && w.a === b),
          )
        )
          result.push({
            a,
            b,
            point: { x: plot.x + c * plot.w, y: plot.y + r * plot.h },
          });
      }
    }
  return result;
}
