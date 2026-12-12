export type Vec = readonly [number, number, number];
export type Mat = readonly [Vec, Vec, Vec];
export type Point = readonly [number, number];
export type Direction = 'east' | 'south' | 'west' | 'north';
export type Face = 'boat' | 'leaf' | 'sun' | 'star' | 'fish' | 'moon';
export type Goal = 'boat' | 'leaf';
export type Pose = { centre: Vec; axes: Mat };
export type Stamp = { direction: Direction; pose: Pose; face: Face };
export type Page = { goal: Goal; stamps: Stamp[] };
export const initial: Pose = {
  centre: [0, 0, 0.5],
  axes: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
};
export const blank = (goal: Goal): Page => ({ goal, stamps: [] });
export const goals: Record<Goal, Point> = { boat: [1, 0], leaf: [0, 1] };
export const strides: Record<Direction, Point> = {
  east: [1, 0],
  south: [0, 1],
  west: [-1, 0],
  north: [0, -1],
};
export const directions: Direction[] = ['east', 'south', 'west', 'north'];
type Side = { n: Vec; u: Vec; v: Vec; colour: string; ink: string };
export const sides: Record<Face, Side> = {
  boat: {
    n: [1, 0, 0],
    u: [0, -1, 0],
    v: [0, 0, -1],
    colour: '#bd813e',
    ink: '#204c78',
  },
  leaf: {
    n: [0, 1, 0],
    u: [1, 0, 0],
    v: [0, 0, -1],
    colour: '#e9ba73',
    ink: '#38653c',
  },
  sun: {
    n: [0, 0, 1],
    u: [1, 0, 0],
    v: [0, 1, 0],
    colour: '#f4cf90',
    ink: '#af591a',
  },
  star: {
    n: [0, 0, -1],
    u: [1, 0, 0],
    v: [0, -1, 0],
    colour: '#e1b06d',
    ink: '#6d3e72',
  },
  fish: {
    n: [-1, 0, 0],
    u: [0, 1, 0],
    v: [0, 0, -1],
    colour: '#e2a35a',
    ink: '#a54d40',
  },
  moon: {
    n: [0, -1, 0],
    u: [-1, 0, 0],
    v: [0, 0, -1],
    colour: '#c38a4b',
    ink: '#396a71',
  },
};
export const faces: Face[] = ['boat', 'leaf', 'sun', 'star', 'fish', 'moon'];
export const add = (a: Vec, b: Vec): Vec => [
  a[0] + b[0],
  a[1] + b[1],
  a[2] + b[2],
];
const mul = (v: Vec, t: number): Vec => [v[0] * t, v[1] * t, v[2] * t];
export function orient(m: Mat, v: Vec): Vec {
  return add(add(mul(m[0], v[0]), mul(m[1], v[1])), mul(m[2], v[2]));
}
export const project = (v: Vec): Point => [
  323 + 66 * v[0] - 54 * v[1],
  226 + 30 * v[0] + 37 * v[1] - 70 * v[2],
];
export const current = (page: Page) => page.stamps.at(-1)?.pose ?? initial;
export function inside(p: Pose, d: Direction) {
  const [x, y] = strides[d];
  return Math.abs(p.centre[0] + x) <= 1 && Math.abs(p.centre[1] + y) <= 1;
}
export function tumble(p: Pose, d: Direction, f: number): Pose {
  const q = Math.max(0, Math.min(1, f)),
    angle = (q * Math.PI) / 2,
    c = q === 1 ? 0 : Math.cos(angle),
    s = q === 1 ? 1 : Math.sin(angle),
    [dx, dy] = strides[d];
  const turn = (v: Vec): Vec =>
    dx
      ? [c * v[0] + dx * s * v[2], v[1], -dx * s * v[0] + c * v[2]]
      : [v[0], c * v[1] + dy * s * v[2], -dy * s * v[1] + c * v[2]];
  const pivot: Vec = [p.centre[0] + dx * 0.5, p.centre[1] + dy * 0.5, 0];
  return {
    centre: add(pivot, turn(add(p.centre, mul(pivot, -1)))),
    axes: [turn(p.axes[0]), turn(p.axes[1]), turn(p.axes[2])],
  };
}
export function geometry(p: Pose, id: Face) {
  const side = sides[id],
    n = orient(p.axes, side.n),
    u = orient(p.axes, side.u),
    v = orient(p.axes, side.v),
    middle = add(p.centre, mul(n, 0.5));
  const corners = [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ].map(([x = 0, y = 0]) => add(middle, add(mul(u, x), mul(v, y))));
  const [x, y] = project(middle),
    [ux, uy] = project(add(middle, u)),
    [vx, vy] = project(add(middle, v));
  return {
    n,
    corners,
    matrix: [
      (ux - x) / 100,
      (uy - y) / 100,
      (vx - x) / 100,
      (vy - y) / 100,
      x,
      y,
    ],
    visible: 3780 * n[0] + 4620 * n[1] + 4062 * n[2] > 1e-7,
  };
}
export function roll(page: Page, d: Direction): Page {
  const start = current(page);
  if (!inside(start, d)) return page;
  const pose = tumble(start, d, 1),
    face = faces.find((k) => orient(pose.axes, sides[k].n)[2] < -0.99);
  if (!face) throw Error('A resting cube has a downward face');
  return { ...page, stamps: [...page.stamps, { direction: d, pose, face }] };
}
export const atGoal = (page: Page) => {
  const [x, y] = goals[page.goal],
    c = current(page).centre;
  return c[0] === x && c[1] === y;
};
export const matches = (page: Page) =>
  atGoal(page) && page.stamps.at(-1)?.face === page.goal;
export const undo = (page: Page): Page => ({
  ...page,
  stamps: page.stamps.slice(0, -1),
});
export function swipe(dx: number, dy: number) {
  let best: Direction = 'east',
    forward = 0,
    alignment = 0;
  const length = Math.hypot(dx, dy);
  for (const d of directions) {
    const [x, y] = strides[d],
      sx = 66 * x - 54 * y,
      sy = 30 * x + 37 * y,
      len = Math.hypot(sx, sy);
    const dot = (dx * sx + dy * sy) / len;
    if (dot > forward) {
      best = d;
      forward = dot;
      alignment = length ? dot / length : 0;
    }
  }
  const [x, y] = strides[best];
  return {
    direction: best,
    progress:
      alignment > 0.79
        ? Math.min(1, forward / Math.hypot(66 * x - 54 * y, 30 * x + 37 * y))
        : 0,
  };
}
