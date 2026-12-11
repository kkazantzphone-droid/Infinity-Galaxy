export type Mirror = 0 | 1;
export type Picture = 'moth' | 'fern';
export type Glass = 'amber' | 'aqua' | 'violet';
export interface Point {
  readonly x: number;
  readonly y: number;
}
export type Angles = readonly [number, number];
export const lamp: Point = { x: 138, y: 102 };
export const pivots: readonly [Point, Point] = [
  { x: 258, y: 222 },
  { x: 399, y: 160 },
];
export const bearings: readonly [readonly number[], readonly number[]] = [
  [5, 10, 15, 20, 25],
  [-55, -40, -25, -10, 5, 20, 35],
];
export const mirrors = [0, 1] as const,
  pictures = ['moth', 'fern'] as const,
  glasses = ['amber', 'aqua', 'violet'] as const;
export const windows: Readonly<Record<Picture, Point>> = {
  moth: { x: 411, y: 60 },
  fern: { x: 475, y: 279 },
};
export const glassRadius = 20;
export const silverHalf: readonly [number, number] = [57, 60];
const radians = (deg: number) => (deg * Math.PI) / 180;
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;
const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x;
const difference = (a: Point, b: Point): Point => ({
  x: a.x - b.x,
  y: a.y - b.y,
});
const along = (p: Point, d: Point, t: number): Point => ({
  x: p.x + d.x * t,
  y: p.y + d.y * t,
});
export function segment(mirror: Mirror, angle: number) {
  const tangent = { x: Math.cos(radians(angle)), y: Math.sin(radians(angle)) };
  return {
    a: along(pivots[mirror], tangent, -silverHalf[mirror]),
    b: along(pivots[mirror], tangent, silverHalf[mirror]),
    tangent,
  };
}
export function reflected(direction: Point, tangent: Point): Point {
  const twice = 2 * dot(direction, tangent);
  return {
    x: twice * tangent.x - direction.x,
    y: twice * tangent.y - direction.y,
  };
}
function segmentHit(origin: Point, direction: Point, a: Point, b: Point) {
  const edge = difference(b, a),
    delta = difference(a, origin),
    den = cross(direction, edge);
  if (Math.abs(den) < 1e-8) return Infinity;
  const t = cross(delta, edge) / den,
    u = cross(delta, direction) / den;
  return t > 1e-6 && u >= 0 && u <= 1 ? t : Infinity;
}
function circleHit(origin: Point, direction: Point, centre: Point) {
  const delta = difference(centre, origin),
    projection = dot(delta, direction);
  const discriminant = glassRadius ** 2 - (dot(delta, delta) - projection ** 2);
  if (discriminant < 0) return Infinity;
  const t = projection - Math.sqrt(discriminant);
  return t > 1e-6 ? t : Infinity;
}
const wall: readonly [Point, Point, Point, Point] = [
  { x: 116, y: 34 },
  { x: 568, y: 34 },
  { x: 568, y: 343 },
  { x: 116, y: 343 },
];
export type End = 'mirror0' | 'mirror1' | 'rock' | Picture;
export interface Ray {
  readonly from: Point;
  readonly to: Point;
  readonly end: End;
}
export function trace(angles: Angles) {
  const rays: Ray[] = [];
  let origin = lamp,
    direction: Point = { x: Math.SQRT1_2, y: Math.SQRT1_2 };
  const silver = [segment(0, angles[0]), segment(1, angles[1])] as const;
  for (let bounce = 0; bounce < 12; bounce++) {
    let distance = Math.min(
        ...wall.map((a, i) =>
          segmentHit(origin, direction, a, wall[(i + 1) % 4] ?? wall[0]),
        ),
      ),
      end: End = 'rock';
    for (const mirror of mirrors) {
      const { a, b } = silver[mirror],
        t = segmentHit(origin, direction, a, b);
      if (t < distance) {
        distance = t;
        end = mirror === 0 ? 'mirror0' : 'mirror1';
      }
    }
    for (const picture of pictures) {
      const t = circleHit(origin, direction, windows[picture]);
      if (t < distance) {
        distance = t;
        end = picture;
      }
    }
    const to = along(origin, direction, distance);
    rays.push({ from: origin, to, end });
    if (end !== 'mirror0' && end !== 'mirror1') return { hit: end, rays };
    direction = reflected(direction, silver[end === 'mirror0' ? 0 : 1].tangent);
    origin = to;
  }
  throw new Error('Unterminated cavern beam');
}
export function snap(mirror: Mirror, angle: number) {
  const list = bearings[mirror];
  return list.reduce(
    (best, value) =>
      Math.abs(value - angle) < Math.abs(best - angle) ? value : best,
    list[0] ?? 0,
  );
}
export function turnOne(angles: Angles, mirror: Mirror, step: -1 | 1) {
  const options = bearings[mirror],
    pos = options.indexOf(angles[mirror]);
  return (
    options[Math.min(options.length - 1, Math.max(0, pos + step))] ??
    angles[mirror]
  );
}
export interface CavernState {
  readonly angles: Angles;
  readonly selected: Mirror;
  readonly glass: Glass;
  readonly earned: Readonly<Partial<Record<Picture, Glass>>>;
  readonly notice: 'none' | 'miss' | 'mounted';
  readonly gallery: boolean;
}
export const opening: CavernState = {
  angles: [25, -25],
  selected: 0,
  glass: 'amber',
  earned: {},
  notice: 'none',
  gallery: false,
};
export function phase(state: CavernState, hit: Picture | 'rock') {
  if (state.gallery) return 'gallery';
  if (state.earned.moth && state.earned.fern) return 'ready';
  if (state.notice !== 'none') return state.notice;
  return hit !== 'rock' && !state.earned[hit] ? 'aligned' : 'aim';
}
type Action =
  | { type: 'select'; mirror: Mirror }
  | { type: 'angle'; mirror: Mirror; angle: number }
  | { type: 'glass'; glass: Glass }
  | { type: 'shine' }
  | { type: 'gallery' }
  | { type: 'replay' };
export function lightCavern(state: CavernState, action: Action): CavernState {
  if (action.type === 'replay') return state.gallery ? opening : state;
  const complete = Boolean(state.earned.moth && state.earned.fern);
  if (action.type === 'gallery')
    return complete ? { ...state, gallery: true } : state;
  if (complete || state.gallery) return state;
  switch (action.type) {
    case 'select':
      return { ...state, selected: action.mirror };
    case 'angle': {
      const angle = snap(action.mirror, action.angle),
        angles: [number, number] = [...state.angles];
      angles[action.mirror] = angle;
      return { ...state, selected: action.mirror, angles, notice: 'none' };
    }
    case 'glass':
      return { ...state, glass: action.glass, notice: 'none' };
    case 'shine': {
      const { hit } = trace(state.angles);
      if (hit === 'rock') return { ...state, notice: 'miss' };
      return {
        ...state,
        earned: state.earned[hit]
          ? state.earned
          : { ...state.earned, [hit]: state.glass },
        notice: 'mounted',
      };
    }
  }
}
