export type Shape = 'moon' | 'star' | 'comet';
export const outline: Record<Shape, string> = {
  moon: 'M15 -25C-7 -31 -27 -17 -28 3C-28 25 -4 35 17 20C4 21 -10 10 -9 -4C-8 -15 1 -23 15 -25Z',
  star: 'M0 -27 8 -9 27 -8 13 5 17 25 0 15 -18 25 -14 5 -28 -8 -8 -10Z',
  comet:
    'M-32 19Q-20 6 -13 -9L-13 0 -3 -14 -5 -7 2 -12 7 -26 13 -17 24 -19 22 -9 30 -2 19 2 17 13 7 7Q-5 9 -17 18L-12 10Z',
};
export type Slot = 0 | 1 | 2;
export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Biscuit {
  readonly shape: Shape;
  readonly status: 'raw' | 'tray' | 'burnt' | 'baked';
  readonly slot: Slot | null;
  readonly plate: Slot | null;
  readonly left: number;
  readonly right: number;
  readonly bakedAngle: 0 | 180;
}
export const shapes = ['moon', 'star', 'comet'] as const;
export const slots = [0, 1, 2] as const;
export const centre: Point = { x: 370, y: 193 };
export const sockets: readonly [Point, Point, Point] = [
  { x: -36, y: -38 },
  { x: 38, y: -29 },
  { x: 0, y: 48 },
];
export const bench: Record<Shape, Point> = {
  moon: { x: 235, y: 348 },
  star: { x: 366, y: 348 },
  comet: { x: 493, y: 348 },
};
export const prep: readonly [Point, Point, Point] = [
  { x: 225, y: 192 },
  { x: 366, y: 192 },
  { x: 507, y: 192 },
];
export function contact(slot: Slot, angle: number, half = 0): Point {
  const place = sockets[slot],
    a = (angle * Math.PI) / 180,
    x = place.x + half,
    y = place.y;
  return {
    x: centre.x + x * Math.cos(a) - y * Math.sin(a),
    y: centre.y + 0.72 * (x * Math.sin(a) + y * Math.cos(a)),
  };
}
export function warmth(x: number) {
  return Math.max(0.35, Math.min(2.65, 1.5 + 0.025 * (x - centre.x)));
}
export const golden = (b: Biscuit) =>
  b.status === 'tray' &&
  Math.min(b.left, b.right) >= 4.3 &&
  Math.max(b.left, b.right) < 8.4;
const raw = (shape: Shape): Biscuit => ({
  shape,
  status: 'raw',
  slot: null,
  plate: null,
  left: 0,
  right: 0,
  bakedAngle: 0,
});
type Note =
  | 'start'
  | 'place'
  | 'bake'
  | 'warm'
  | 'turn'
  | 'early'
  | 'done'
  | 'scorched'
  | 'crumb'
  | 'lifted'
  | 'arrange'
  | 'display'
  | 'occupied';
export interface Kitchen {
  readonly phase: 'oven' | 'turning' | 'arrange' | 'window';
  readonly pieces: Record<Shape, Biscuit>;
  readonly selected: Shape;
  readonly angle: 0 | 180;
  readonly crumbs: readonly Shape[];
  readonly ticks: number;
  readonly note: Note;
}
export const opening: Kitchen = {
  phase: 'oven',
  pieces: { moon: raw('moon'), star: raw('star'), comet: raw('comet') },
  selected: 'moon',
  angle: 0,
  crumbs: [],
  ticks: 0,
  note: 'start',
};
export type Action =
  | { type: 'choose'; shape: Shape }
  | { type: 'place' | 'arrange'; slot: Slot; shape?: Shape }
  | { type: 'turn' | 'settle' | 'tick' | 'lift' | 'crumb' | 'open' | 'replay' };
const setPiece = (s: Kitchen, b: Biscuit) => ({ ...s.pieces, [b.shape]: b });
export function bake(s: Kitchen, a: Action): Kitchen {
  const b = s.pieces[s.selected];
  if (a.type === 'replay') return s.phase === 'window' ? opening : s;
  if (a.type === 'settle')
    return s.phase === 'turning'
      ? { ...s, phase: 'oven', angle: s.angle === 0 ? 180 : 0, note: 'turn' }
      : s;
  if (s.phase === 'turning' || s.phase === 'window') return s;
  if (a.type === 'choose') {
    const part = s.pieces[a.shape];
    return {
      ...s,
      selected: a.shape,
      note:
        s.phase === 'arrange'
          ? 'arrange'
          : part.status === 'burnt'
            ? 'scorched'
            : golden(part)
              ? 'done'
              : part.status === 'raw'
                ? 'place'
                : 'bake',
    };
  }
  if (a.type === 'arrange' && s.phase === 'arrange') {
    const piece = s.pieces[a.shape ?? s.selected],
      other = shapes.map((k) => s.pieces[k]).find((q) => q.plate === a.slot);
    const pieces = setPiece(s, { ...piece, plate: a.slot });
    if (other && other.shape !== piece.shape)
      pieces[other.shape] = { ...other, plate: piece.plate };
    return {
      ...s,
      pieces,
      selected: shapes.find((k) => pieces[k].plate === null) ?? piece.shape,
      note: 'display',
    };
  }
  if (a.type === 'open')
    return s.phase === 'arrange' &&
      shapes.every((k) => s.pieces[k].plate !== null)
      ? { ...s, phase: 'window' }
      : s;
  if (s.phase !== 'oven') return s;
  switch (a.type) {
    case 'place': {
      const piece = s.pieces[a.shape ?? s.selected];
      if (piece.status !== 'raw') return s;
      if (shapes.some((k) => s.pieces[k].slot === a.slot))
        return { ...s, note: 'occupied' };
      return {
        ...s,
        selected: piece.shape,
        pieces: setPiece(s, { ...piece, status: 'tray', slot: a.slot }),
        note: 'bake',
      };
    }
    case 'turn':
      return { ...s, phase: 'turning' };
    case 'tick': {
      const pieces = { ...s.pieces };
      let warming = false;
      for (const shape of shapes) {
        const p = pieces[shape];
        if (p.status !== 'tray' || p.slot === null) continue;
        warming = true;
        const left =
            Math.round(
              (p.left + warmth(contact(p.slot, s.angle, -14).x)) * 1000,
            ) / 1000,
          right =
            Math.round(
              (p.right + warmth(contact(p.slot, s.angle, 14).x)) * 1000,
            ) / 1000;
        pieces[shape] = {
          ...p,
          left,
          right,
          status: Math.max(left, right) >= 8.4 ? 'burnt' : 'tray',
        };
      }
      if (!warming) return s;
      const current = pieces[s.selected];
      return {
        ...s,
        pieces,
        ticks: s.ticks + 1,
        note:
          current.status === 'burnt'
            ? 'scorched'
            : golden(current)
              ? 'done'
              : 'warm',
      };
    }
    case 'lift': {
      if (!golden(b))
        return { ...s, note: b.status === 'burnt' ? 'scorched' : 'early' };
      const pieces = setPiece(s, {
          ...b,
          status: 'baked',
          slot: null,
          bakedAngle: s.angle,
        }),
        finished = shapes.every((k) => pieces[k].status === 'baked');
      return {
        ...s,
        pieces,
        selected: finished
          ? 'moon'
          : (shapes.find(
              (k) => pieces[k].status === 'burnt' || golden(pieces[k]),
            ) ??
            shapes.find((k) => pieces[k].status !== 'baked') ??
            s.selected),
        phase: finished ? 'arrange' : 'oven',
        note: finished ? 'arrange' : 'lifted',
      };
    }
    case 'crumb':
      return b.status === 'burnt'
        ? {
            ...s,
            pieces: setPiece(s, raw(b.shape)),
            crumbs: [...s.crumbs, b.shape],
            note: 'crumb',
          }
        : s;
    default:
      return s;
  }
}
const stops: readonly (readonly [number, readonly [number, number, number]])[] =
  [
    [0, [246, 219, 168]],
    [2.5, [233, 189, 125]],
    [4.3, [228, 170, 86]],
    [6, [202, 133, 66]],
    [7.25, [168, 98, 53]],
    [8.4, [91, 54, 43]],
    [11, [58, 43, 38]],
  ];
export function colour(heat: number) {
  let prev = stops[0] as (typeof stops)[number];
  for (const stop of stops.slice(1)) {
    if (heat <= stop[0]) {
      const t = Math.max(0, (heat - prev[0]) / (stop[0] - prev[0]));
      return (
        'rgb(' +
        prev[1]
          .map((c, i) => Math.round(c + ((stop[1][i] ?? c) - c) * t))
          .join(', ') +
        ')'
      );
    }
    prev = stop;
  }
  return 'rgb(58, 43, 38)';
}
