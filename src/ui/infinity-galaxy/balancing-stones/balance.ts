export type StoneId = 'slate' | 'honey' | 'rose' | 'moss' | 'chalk' | 'plum';
export type Trail = 'lake' | 'ridge';
export type Point = { x: number; y: number };
export type Edge = readonly [number, number];
export type Placed = { id: StoneId; x: number; y: number };
type Shape = {
  height: number;
  top: Edge;
  foot: Edge;
  points: Point[];
  mass: number;
  cx: number;
  cy: number;
  colours: readonly [string, string, string];
};
function rock(
  height: number,
  top: Edge,
  foot: Edge,
  outline: Edge[],
  colours: Shape['colours'],
): Shape {
  const points = outline.map(([x, y]) => ({ x, y }));
  let twice = 0,
    mx = 0,
    my = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length];
    if (!a || !b) continue;
    const c = a.x * b.y - b.x * a.y;
    twice += c;
    mx += (a.x + b.x) * c;
    my += (a.y + b.y) * c;
  }
  return {
    height,
    top,
    foot,
    points,
    mass: Math.abs(twice) / 2,
    cx: mx / (3 * twice),
    cy: my / (3 * twice),
    colours,
  };
}
export const ids: StoneId[] = [
  'slate',
  'honey',
  'rose',
  'moss',
  'chalk',
  'plum',
];
export const shapes: Record<StoneId, Shape> = {
  slate: rock(
    30,
    [-27, 24],
    [-32, 30],
    [
      [-27, -30],
      [24, -30],
      [43, -24],
      [54, -12],
      [44, -4],
      [30, 0],
      [-32, 0],
      [-51, -7],
      [-55, -14],
      [-44, -23],
    ],
    ['#586a7c', '#a9bcc3', '#354553'],
  ),
  honey: rock(
    27,
    [-17, 28],
    [-25, 27],
    [
      [-17, -27],
      [28, -27],
      [38, -19],
      [42, -9],
      [27, 0],
      [-25, 0],
      [-40, -6],
      [-44, -14],
      [-32, -22],
    ],
    ['#c88842', '#f3d996', '#8d5835'],
  ),
  rose: rock(
    35,
    [-26, 17],
    [-31, 27],
    [
      [-26, -35],
      [17, -35],
      [37, -29],
      [49, -15],
      [44, -6],
      [27, 0],
      [-31, 0],
      [-47, -8],
      [-46, -19],
    ],
    ['#b57470', '#efbaa1', '#794d51'],
  ),
  moss: rock(
    30,
    [-23, 25],
    [-26, 26],
    [
      [-23, -30],
      [25, -30],
      [39, -23],
      [44, -11],
      [26, 0],
      [-26, 0],
      [-43, -7],
      [-47, -17],
      [-36, -25],
    ],
    ['#739776', '#b7cba0', '#475e52'],
  ),
  chalk: rock(
    22,
    [-27, 22],
    [-31, 22],
    [
      [-27, -22],
      [22, -22],
      [38, -18],
      [43, -8],
      [22, 0],
      [-31, 0],
      [-48, -6],
      [-48, -12],
    ],
    ['#d2c7ac', '#faf0cb', '#8f8369'],
  ),
  plum: rock(
    34,
    [-18, 18],
    [-21, 24],
    [
      [-18, -34],
      [18, -34],
      [35, -26],
      [40, -14],
      [33, -6],
      [24, 0],
      [-21, 0],
      [-34, -7],
      [-39, -17],
      [-32, -26],
    ],
    ['#816781', '#bd9fb6', '#58485e'],
  ),
};
export const pedestal = { x: 355, y: 231 },
  ground = 274;
export const feet: Record<Trail, Edge> = { lake: [-52, 52], ridge: [-46, 45] };
export const finalPlaces: Record<Trail, Point> = {
  lake: { x: 187, y: 263 },
  ridge: { x: 493, y: 263 },
};
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(b, n));
export function source(id: StoneId): Point {
  const i = ids.indexOf(id);
  return { x: 198 + (i % 3) * 137, y: i < 3 ? 318 : 376 };
}
export function topY(stack: Placed[]) {
  const last = stack.at(-1);
  return last ? last.y - shapes[last.id].height : pedestal.y;
}
export function support(stack: Placed[], trail: Trail): Edge {
  const last = stack.at(-1),
    [a, b] = last ? shapes[last.id].top : feet[trail],
    x = last?.x ?? pedestal.x;
  return [x + a, x + b];
}
export type Joint = {
  index: number;
  left: number;
  right: number;
  load: number;
  y: number;
  balanced: boolean;
  pivot: number;
  direction: 1 | -1;
};
export function joints(stack: Placed[], trail: Trail): Joint[] {
  let mass = 0,
    moment = 0;
  const out: Joint[] = [];
  for (let i = stack.length - 1; i >= 0; i--) {
    const p = stack[i];
    if (!p) continue;
    const stone = shapes[p.id];
    mass += stone.mass;
    moment += (p.x + stone.cx) * stone.mass;
    const load = moment / mass;
    const previous = stack[i - 1];
    const edge = previous ? shapes[previous.id].top : feet[trail],
      x = previous?.x ?? pedestal.x;
    const floorL = x + edge[0],
      floorR = x + edge[1],
      left = Math.max(floorL, p.x + stone.foot[0]),
      right = Math.min(floorR, p.x + stone.foot[1]);
    const direction = load < (left + right) / 2 ? -1 : 1,
      balanced = left <= right && load >= left - 1e-8 && load <= right + 1e-8;
    const pivot = clamp(direction === 1 ? right : left, floorL, floorR);
    out.unshift({
      index: i,
      left,
      right,
      load,
      y: p.y,
      balanced,
      pivot,
      direction,
    });
  }
  return out;
}
export type Fall = { joint: Joint; pieces: Placed[] };
export function place(stack: Placed[], id: StoneId, x: number, trail: Trail) {
  const stone = { id, x, y: topY(stack) },
    attempt = [...stack, stone],
    contacts = joints(attempt, trail),
    fail = contacts.find((j) => !j.balanced);
  return fail
    ? {
        stack: attempt.slice(0, fail.index),
        fall: { joint: fail, pieces: attempt.slice(fail.index) },
      }
    : { stack: attempt, fall: null };
}
// After tipping, each rock rolls onto its original flat crown. If the
// bank runs out of room, the next rock settles on an earlier fallen rock.
function restingPlaces(fall: Fall) {
  const dir = fall.joint.direction,
    columns: { x: number; top: number }[] = [],
    result: Point[] = [];
  let edge = pedestal.x + dir * 55;
  for (const p of fall.pieces) {
    const s = shapes[p.id],
      left = -Math.max(...s.points.map((v) => v.x)),
      right = -Math.min(...s.points.map((v) => v.x));
    const x = edge - (dir === 1 ? left : right);
    if (!columns.length || (x + left >= 4 && x + right <= 597)) {
      const top = ground - s.height;
      columns.push({ x, top });
      result.push({ x, y: top });
      edge = x + (dir === 1 ? right : left) + dir * 3;
    } else {
      const supporting = columns.reduce((a, b) => (a.top >= b.top ? a : b));
      supporting.top -= s.height;
      result.push({ x: supporting.x, y: supporting.top });
    }
  }
  return result;
}
export function fallenPose(fall: Fall, i: number, t: number) {
  const p = fall.pieces[i];
  if (!p) throw Error('Missing fallen stone');
  if (fall.joint.left > fall.joint.right) {
    const k = clamp(t, 0, 1);
    return { x: p.x, y: p.y + (ground - p.y) * k * k, angle: 0 };
  }
  const j = fall.joint,
    k = clamp(t, 0, 1),
    tipAngle = 63 + 9 * i,
    roll = clamp((k - 0.58) / 0.42, 0, 1),
    ang =
      j.direction *
      (tipAngle * Math.min(1, k / 0.72) ** 1.5 +
        (180 - tipAngle) * roll * roll * (3 - 2 * roll)),
    a = (ang * Math.PI) / 180,
    cs = Math.cos(a),
    sn = Math.sin(a);
  const dx = p.x - j.pivot,
    dy = p.y - j.y,
    tx = j.pivot + dx * cs - dy * sn,
    ty = j.y + dx * sn + dy * cs;
  const down = clamp((k - 0.38) / 0.62, 0, 1),
    rest = restingPlaces(fall)[i] ?? p;
  const floor =
    ground - Math.max(...shapes[p.id].points.map((v) => v.x * sn + v.y * cs));
  return {
    x: tx + (rest.x - tx) * down,
    y: Math.min(floor, ty + (rest.y - ty) * down * down),
    angle: ang,
  };
}
export type Marker = { trail: Trail; stack: Placed[] };
