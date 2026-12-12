export type Figure = 'duck' | 'boat';
export type Point = { x: number; y: number };
export const ids = [
  'a',
  'b',
  'medium',
  'small',
  'little',
  'square',
  'slant',
] as const;
export type Id = (typeof ids)[number];
export type Pose = Point & { angle: number; flip: boolean };
export type Tile = Pose & { id: Id; slot: Id | null; stain: number };
export type SetOfTiles = Record<Id, Tile>;
type Pair = [number, number];
export const unit = 46;
export const coords = (ps: Point[]) => ps.map((p) => p.x + ',' + p.y).join(' ');
const triangle = (leg: number): Pair[] => [
  [0, 0],
  [leg, 0],
  [0, leg],
];
const outlines: Record<Id, Pair[]> = {
  a: triangle(2),
  b: triangle(2),
  medium: triangle(Math.SQRT2),
  small: triangle(1),
  little: triangle(1),
  square: [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ],
  slant: [
    [0, 0],
    [1, 0],
    [2, 1],
    [1, 1],
  ],
};
function center(ps: Point[]): Point {
  return {
    x: ps.reduce((a, p) => a + p.x, 0) / ps.length,
    y: ps.reduce((a, p) => a + p.y, 0) / ps.length,
  };
}
export const localShape = (id: Id): Point[] => {
  const points = outlines[id].map(([x, y]) => ({ x: x * unit, y: y * unit })),
    c = center(points);
  return points.map((p) => ({ x: p.x - c.x, y: p.y - c.y }));
};
export const norm = (a: number) => ((a % 360) + 360) % 360;
export function transform(p: Point, pose: Pose): Point {
  const a = (pose.angle * Math.PI) / 180,
    x = p.x * (pose.flip ? -1 : 1);
  return {
    x: pose.x + x * Math.cos(a) - p.y * Math.sin(a),
    y: pose.y + x * Math.sin(a) + p.y * Math.cos(a),
  };
}
export const polygon = (id: Id, pose: Pose) =>
  localShape(id).map((p) => transform(p, pose));
export const sameKind = (a: Id, b: Id) =>
  a === b ||
  (['a', 'b'].includes(a) && ['a', 'b'].includes(b)) ||
  (['small', 'little'].includes(a) && ['small', 'little'].includes(b));
const designs: Record<Figure, Record<Id, Pair[]>> = {
  duck: {
    a: [
      [0, 2],
      [2, 2],
      [2, 4],
    ],
    b: [
      [2, 2],
      [4, 2],
      [2, 4],
    ],
    medium: [
      [0, 2],
      [1, 1],
      [2, 2],
    ],
    small: [
      [4, 0],
      [5, 1],
      [4, 1],
    ],
    little: [
      [2, 4],
      [3, 3],
      [3, 4],
    ],
    square: [
      [3, 0],
      [4, 0],
      [4, 1],
      [3, 1],
    ],
    slant: [
      [2, 2],
      [3, 2],
      [4, 1],
      [3, 1],
    ],
  },
  boat: {
    a: [
      [0.2, 2],
      [2.2, 2],
      [2.2, 0],
    ],
    b: [
      [2.35, 2],
      [2.35, 0],
      [4.35, 2],
    ],
    medium: [
      [2, 2],
      [4, 2],
      [3, 3],
    ],
    small: [
      [0, 2],
      [1, 2],
      [1, 3],
    ],
    little: [
      [2, 2],
      [3, 3],
      [2, 3],
    ],
    square: [
      [1, 2],
      [2, 2],
      [2, 3],
      [1, 3],
    ],
    slant: [
      [4, 2],
      [5, 2],
      [4, 3],
      [3, 3],
    ],
  },
};
function socket(figure: Figure, id: Id): Pose {
  const pts = designs[figure][id].map(([x, y]) => ({
      x: 245 + x * unit,
      y: (figure === 'duck' ? 122 : 151) + y * unit,
    })),
    c = center(pts);
  for (const flip of [false, true])
    for (let angle = 0; angle < 360; angle += 45) {
      const pose = { ...c, angle, flip };
      if (
        polygon(id, pose).every((p) =>
          pts.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 0.001),
        )
      )
        return pose;
    }
  throw new Error('Unmatched tangram outline ' + figure + ' ' + id);
}
function makeRecord<T>(fn: (id: Id) => T): Record<Id, T> {
  return {
    a: fn('a'),
    b: fn('b'),
    medium: fn('medium'),
    small: fn('small'),
    little: fn('little'),
    square: fn('square'),
    slant: fn('slant'),
  };
}
export const targets = {
  duck: makeRecord((id) => socket('duck', id)),
  boat: makeRecord((id) => socket('boat', id)),
};
const rack: Point[] = [
  { x: 112, y: 180 },
  { x: 151, y: 326 },
  { x: 337, y: 349 },
  { x: 495, y: 348 },
  { x: 73, y: 288 },
];
export function fresh(figure: Figure): SetOfTiles {
  const loose: Id[] = ['a', 'small', 'slant'];
  return makeRecord((id) => {
    const pose = targets[figure][id],
      n = loose.indexOf(id);
    return {
      ...pose,
      ...(n >= 0 ? rack[n] : {}),
      angle: n === 1 ? norm(pose.angle - 45) : pose.angle,
      flip: n === 2 ? !pose.flip : pose.flip,
      id,
      stain: 0,
      slot: n < 0 ? id : null,
    };
  });
}
export function overlap(a: Point[], b: Point[]): boolean {
  for (const ps of [a, b])
    for (const [i, p] of ps.entries()) {
      const q = ps[(i + 1) % ps.length];
      if (!q) continue;
      const len = Math.hypot(q.x - p.x, q.y - p.y);
      const nx = (p.y - q.y) / len,
        ny = (q.x - p.x) / len;
      const aa = a.map((v) => v.x * nx + v.y * ny),
        bb = b.map((v) => v.x * nx + v.y * ny);
      if (
        Math.min(Math.max(...aa), Math.max(...bb)) -
          Math.max(Math.min(...aa), Math.min(...bb)) <=
        0.08
      )
        return false;
    }
  return true;
}
export function bounded(id: Id, pose: Pose): Pose {
  const ps = polygon(id, pose),
    xs = ps.map((p) => p.x),
    ys = ps.map((p) => p.y);
  return {
    ...pose,
    x:
      pose.x +
      Math.max(0, 5 - Math.min(...xs)) -
      Math.max(0, Math.max(...xs) - 595),
    y:
      pose.y +
      Math.max(0, 6 - Math.min(...ys)) -
      Math.max(0, Math.max(...ys) - 394),
  };
}
export type Result =
  | 'ready'
  | 'move'
  | 'seat'
  | 'turn'
  | 'flip'
  | 'blocked'
  | 'miss'
  | 'stain'
  | 'undo'
  | 'more'
  | 'next'
  | 'end';
const available = (tiles: SetOfTiles, slot: Id, except: Id) =>
  !ids.some((k) => k !== except && tiles[k].slot === slot);
export function openSocket(
  figure: Figure,
  tiles: SetOfTiles,
  id: Id,
): Id | null {
  const candidates = ids.filter(
    (k) => sameKind(k, id) && available(tiles, k, id),
  );
  return (
    candidates.sort((a, b) => {
      const at = tiles[id],
        d = (k: Id) =>
          Math.hypot(targets[figure][k].x - at.x, targets[figure][k].y - at.y);
      return d(a) - d(b);
    })[0] ?? null
  );
}
export function restoreToRack(tiles: SetOfTiles, id: Id): SetOfTiles {
  const tile = tiles[id];
  const at = rack.find(
    (p) =>
      !ids.some(
        (k) =>
          k !== id &&
          overlap(polygon(id, { ...tile, ...p }), polygon(k, tiles[k])),
      ),
  );
  return at ? { ...tiles, [id]: { ...tile, ...at, slot: null } } : tiles;
}
export function drop(
  figure: Figure,
  tiles: SetOfTiles,
  id: Id,
  desired: Pose,
): { tiles: SetOfTiles; result: Result } {
  const pose = bounded(id, desired),
    shape = tiles[id],
    period = id === 'square' ? 90 : id === 'slant' ? 180 : 360;
  let result: Result = 'move',
    slot: Id | null = null,
    landing = pose;
  const valid = ids
    .filter((k) => sameKind(k, id) && available(tiles, k, id))
    .map((k) => ({ k, t: targets[figure][k] }))
    .sort(
      (a, b) =>
        Math.hypot(a.t.x - pose.x, a.t.y - pose.y) -
        Math.hypot(b.t.x - pose.x, b.t.y - pose.y),
    );
  const nearest = valid[0];
  if (nearest && Math.hypot(nearest.t.x - pose.x, nearest.t.y - pose.y) <= 30) {
    const t = nearest.t,
      rotation = norm(pose.angle - t.angle),
      turn = ((rotation + period / 2) % period) - period / 2;
    if (id === 'slant' && pose.flip !== t.flip) result = 'flip';
    else if (Math.abs(turn) > 22.51) result = 'turn';
    else {
      landing = { ...t, angle: norm(pose.angle - turn) };
      slot = nearest.k;
      result = 'seat';
    }
  }
  if (
    ids.some(
      (k) => k !== id && overlap(polygon(id, landing), polygon(k, tiles[k])),
    )
  )
    return {
      tiles,
      result: result === 'flip' || result === 'turn' ? result : 'blocked',
    };
  return { tiles: { ...tiles, [id]: { ...shape, ...landing, slot } }, result };
}
export const complete = (t: SetOfTiles) =>
  ids.every((id) => t[id].slot !== null);
export const nextLoose = (t: SetOfTiles): Id =>
  ids.find((id) => t[id].slot === null) ?? 'a';
