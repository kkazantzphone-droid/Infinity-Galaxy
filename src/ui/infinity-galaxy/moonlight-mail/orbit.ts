export type Point = { x: number; y: number };
export type Box = 'star' | 'flower';
export type Receipt = Box | 'moon' | 'space' | 'loop';
export type Flight = { push: Point; points: Point[]; receipt: Receipt };
export const launch = { x: 168, y: 200 };
export const centre = { x: 300, y: 200 };
export const boxes: Record<Box, Point> = {
  star: { x: 300, y: 68 },
  flower: { x: 300, y: 332 },
};
export const arrowScale = 18;
export const initialPush = { x: 0, y: -3.1 };
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export function resize(push: Point, length: number): Point {
  const size = Math.hypot(push.x, push.y);
  const clipped = Math.min(6.1, Math.max(1.1, length));
  return size > 0
    ? { x: (push.x * clipped) / size, y: (push.y * clipped) / size }
    : { x: 0, y: -clipped };
}
export function fromTip(tip: Point): Point {
  const v = {
    x: (tip.x - launch.x) / arrowScale,
    y: (tip.y - launch.y) / arrowScale,
  };
  return resize(v, Math.hypot(v.x, v.y));
}
function gravity(p: Point): Point {
  const dx = centre.x - p.x,
    dy = centre.y - p.y;
  const factor = 2200 / Math.hypot(dx, dy) ** 3;
  return { x: dx * factor, y: dy * factor };
}
function arrival(p: Point): Receipt | null {
  if (distance(p, boxes.star) <= 19) return 'star';
  if (distance(p, boxes.flower) <= 19) return 'flower';
  if (distance(p, centre) <= 58) return 'moon';
  if (p.x < 12 || p.x > 588 || p.y < 10 || p.y > 390) return 'space';
  return null;
}
// Each point is one equal step in time. Two half-kicks bend the path toward
// the moon on both sides of the drift, even near the surface.
export function fly(push: Point): Flight {
  const points = [launch];
  let p = launch,
    v = push,
    force = gravity(p);
  for (let tick = 0; tick < 180; tick++) {
    const half = { x: v.x + force.x / 2, y: v.y + force.y / 2 };
    p = { x: p.x + half.x, y: p.y + half.y };
    force = gravity(p);
    v = { x: half.x + force.x / 2, y: half.y + force.y / 2 };
    points.push(p);
    const receipt = arrival(p);
    if (receipt) return { push, points, receipt };
  }
  return { push, points, receipt: 'loop' };
}
export function line(points: Point[]) {
  return points.map((p) => p.x.toFixed(2) + ',' + p.y.toFixed(2)).join(' ');
}
type Book = Partial<Record<Box, Flight>>;
export type State = {
  phase: 'aim' | 'flying' | 'landed' | 'chart';
  push: Point;
  run: Flight | null;
  frame: number;
  book: Book;
  missed: boolean;
  repeated: boolean;
};
export const opening: State = {
  phase: 'aim',
  push: initialPush,
  run: null,
  frame: 0,
  book: {},
  missed: false,
  repeated: false,
};
type Action =
  | { type: 'set' | 'send'; push: Point }
  | { type: 'step'; by: number }
  | { type: 'again' | 'next' | 'chart' | 'replay' };
export function play(s: State, action: Action): State {
  switch (action.type) {
    case 'set':
      return s.phase === 'aim' ? { ...s, push: action.push } : s;
    case 'send':
      return s.phase === 'aim'
        ? {
            ...s,
            push: action.push,
            run: fly(action.push),
            phase: 'flying',
            frame: 0,
            repeated: false,
          }
        : s;
    case 'step': {
      if (s.phase !== 'flying' || !s.run || action.by <= 0) return s;
      const frame = Math.min(s.frame + action.by, s.run.points.length - 1);
      if (frame < s.run.points.length - 1) return { ...s, frame };
      const box = s.run.receipt;
      if (box !== 'star' && box !== 'flower')
        return { ...s, frame, phase: 'landed', missed: true };
      const repeated = !!s.book[box];
      return {
        ...s,
        phase: 'landed',
        frame,
        repeated,
        book: repeated ? s.book : { ...s.book, [box]: s.run },
      };
    }
    case 'again':
    case 'next': {
      if (s.phase !== 'landed') return s;
      const push =
        action.type === 'again'
          ? s.push
          : { x: 0, y: s.book.star ? 3.1 : -3.1 };
      return { ...s, push, run: null, frame: 0, phase: 'aim', repeated: false };
    }
    case 'chart':
      return s.phase === 'landed' && s.book.star && s.book.flower
        ? { ...s, phase: 'chart' }
        : s;
    case 'replay':
      return s.phase === 'chart' ? opening : s;
  }
}
