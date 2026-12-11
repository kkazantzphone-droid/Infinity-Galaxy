export const laces = ['berry', 'honey'] as const;
export type Lace = (typeof laces)[number];
export type Point = { x: number; y: number };
export type Phase =
  | 'cross'
  | 'tuck'
  | 'snug'
  | 'loops'
  | 'loop-cross'
  | 'loop-tuck'
  | 'pull'
  | 'ready'
  | 'rink';
export type Bow = {
  phase: Phase;
  selected: Lace;
  base: Lace | null;
  over: Lace | null;
  loops: Record<Lace, boolean>;
  miss: boolean;
};
export const opening: Bow = {
  phase: 'cross',
  selected: 'berry',
  base: null,
  over: null,
  loops: { berry: false, honey: false },
  miss: false,
};
export const other = (id: Lace): Lace => (id === 'berry' ? 'honey' : 'berry');
const sign = (id: Lace) => (id === 'berry' ? -1 : 1);
const point = (x: number, y: number): Point => ({ x, y });
export const ink = { berry: '#e57094', honey: '#f3c45d' };
export function usable(s: Bow, id: Lace) {
  if (s.phase === 'ready' || s.phase === 'rink') return false;
  if (s.phase === 'tuck') return s.base === id;
  if (s.phase === 'loop-tuck') return s.over === id;
  return s.phase !== 'loops' || !s.loops[id];
}
export function grip(s: Bow, id: Lace): Point {
  const home = sign(id),
    away = -home;
  switch (s.phase) {
    case 'cross':
      return point(home * 89, -67);
    case 'tuck':
      return point(away * 69, -68);
    case 'snug':
      return point(away * 68, -37);
    case 'loops':
      return s.loops[id] ? point(away * 65, -63) : point(away * 102, -35);
    case 'loop-cross':
      return point(away * 65, -63);
    case 'loop-tuck':
      return point(home * 49, -53);
    case 'pull':
      return point(home * 46, -27);
    default:
      return point(home * (s.over === id ? 83 : 75), s.over === id ? -51 : -34);
  }
}
export function target(s: Bow, id: Lace): Point {
  const home = sign(id),
    away = -home;
  switch (s.phase) {
    case 'cross':
      return point(away * 69, -68);
    case 'tuck':
      return point(0, -12);
    case 'snug':
      return point(away * 102, -35);
    case 'loops':
      return point(away * 32, 50);
    case 'loop-cross':
      return point(home * 49, -53);
    case 'loop-tuck':
      return point(0, -12);
    case 'pull':
      return point(home * (s.over === id ? 83 : 75), s.over === id ? -51 : -34);
    default:
      return grip(s, id);
  }
}
export type Action =
  | { type: 'select'; id: Lace }
  | { type: 'place'; id: Lace; point: Point }
  | { type: 'skate' | 'replay' };
export function tie(s: Bow, a: Action): Bow {
  if (a.type === 'replay') return opening;
  if (a.type === 'skate')
    return s.phase === 'ready' ? { ...s, phase: 'rink' } : s;
  if (!('id' in a) || !usable(s, a.id)) return s;
  if (a.type === 'select') return { ...s, selected: a.id, miss: false };
  const t = target(s, a.id);
  if (((a.point.x - t.x) / 25) ** 2 + ((a.point.y - t.y) / 32) ** 2 > 1)
    return { ...s, miss: true, selected: a.id };
  const next = { ...s, selected: a.id, miss: false };
  switch (s.phase) {
    case 'cross':
      return { ...next, phase: 'tuck', base: a.id };
    case 'tuck':
      return { ...next, phase: 'snug' };
    case 'snug':
      return { ...next, phase: 'loops' };
    case 'loops': {
      const loops = { ...s.loops, [a.id]: true };
      return {
        ...next,
        loops,
        selected: other(a.id),
        phase: loops.berry && loops.honey ? 'loop-cross' : 'loops',
      };
    }
    case 'loop-cross':
      return { ...next, phase: 'loop-tuck', over: a.id };
    case 'loop-tuck':
      return { ...next, phase: 'pull' };
    case 'pull':
      return { ...next, phase: 'ready' };
    default:
      return s;
  }
}
type Geometry = {
  body: string;
  tail: string | null;
  loop: string | null;
  tipped: Point;
};
const xy = (p: Point) => p.x.toFixed(2) + ' ' + p.y.toFixed(2);
/**
 * Each cord starts at its eyelet and ends at its aglet. A bight is a bend
 * in a single cord; its loose end remains below it after the loop is tucked.
 */
export function strand(s: Bow, id: Lace, pointer: Point | null): Geometry {
  const side = sign(id),
    out = -side,
    moving = grip(s, id),
    t = pointer ?? moving;
  const stem = 'M' + side * 60 + ' 30';
  const secured =
    stem + ' Q' + side * 37 + ' 13 ' + side * 9 + ' 3 Q0 -3 ' + out * 5 + ' 1';
  if (s.phase === 'cross')
    return {
      body: stem + ' Q' + side * 60 + ' 7 ' + xy(t),
      loop: null,
      tail: null,
      tipped: t,
    };
  if (s.phase === 'tuck') {
    const root = stem + ' Q' + side * 32 + ' 12 ' + out * 2 + ' -25';
    const bend =
      id === s.base ? ' Q' + out * 48 + ' -52 ' : ' Q' + out * 24 + ' -39 ';
    return { body: root + bend + xy(t), loop: null, tail: null, tipped: t };
  }
  if (s.phase === 'snug') {
    const root =
      stem +
      ' Q' +
      side * 27 +
      ' -7 ' +
      out * 3 +
      ' -17 Q' +
      out * 17 +
      ' 5 ' +
      out * 6 +
      ' 6';
    return {
      body: root + ' Q' + out * 41 + ' -2 ' + xy(t),
      loop: null,
      tail: null,
      tipped: t,
    };
  }
  if (s.phase === 'loops' && !s.loops[id]) {
    if (!pointer)
      return {
        body: secured + ' Q' + out * 46 + ' 2 ' + xy(t),
        loop: null,
        tail: null,
        tipped: t,
      };
    const f = Math.min(
      1,
      Math.hypot(t.x - moving.x, t.y - moving.y) /
        Math.hypot(moving.x - out * 32, moving.y - 50),
    );
    const crown = point(out * (79 - 12 * f), -25 - 37 * f);
    return {
      body:
        secured +
        ' Q' +
        out * 49 +
        ' ' +
        (-10 - 9 * f) +
        ' ' +
        xy(crown) +
        ' Q' +
        out * (93 - 12 * f) +
        ' ' +
        (-30 - 19 * f) +
        ' ' +
        xy(t),
      loop: null,
      tail: null,
      tipped: t,
    };
  }
  const tight = s.phase === 'ready' || s.phase === 'rink';
  const isPulled = s.phase === 'pull' && pointer;
  const crown = tight ? grip(s, id) : t;
  const facing = crown.x < 0 ? -1 : 1;
  const root = point(facing * 4, -3),
    crownWidth = Math.min(26, Math.max(14, Math.abs(crown.x) * 0.31));
  const loop =
    'M' +
    xy(root) +
    ' C' +
    facing * 25 +
    ' ' +
    crown.y * 0.75 +
    ' ' +
    (crown.x - facing * crownWidth) +
    ' ' +
    (crown.y - 16) +
    ' ' +
    xy(crown) +
    ' C' +
    (crown.x + facing * crownWidth) +
    ' ' +
    (crown.y + 19) +
    ' ' +
    facing * 30 +
    ' -3 ' +
    facing * 4 +
    ' 3';
  const tailEnd = point(
    out * (tight ? 37 : isPulled ? 34 : 32),
    tight ? (s.over === id ? 62 : 76) : 50,
  );
  const tail =
    'M' +
    facing * 4 +
    ' 3 Q' +
    out * 31 +
    ' 13 ' +
    out * 33 +
    ' 29 Q' +
    out * 43 +
    ' 42 ' +
    xy(tailEnd);
  return { body: secured, loop, tail, tipped: tailEnd };
}
