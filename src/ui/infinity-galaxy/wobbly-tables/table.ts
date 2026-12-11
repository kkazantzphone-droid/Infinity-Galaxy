export type Picnic = 'tea' | 'cake';
export type Corner = 0 | 1 | 2 | 3;
export type Four = [number, number, number, number];
export type Point = { x: number; y: number };
type V3 = { x: number; y: number; z: number };
export const corners: Corner[] = [0, 1, 2, 3],
  uv: Point[] = [
    { x: -1, y: -1 },
    { x: 1, y: -1 },
    { x: 1, y: 1 },
    { x: -1, y: 1 },
  ];
export const stones: Record<Picnic, Four> = {
  tea: [18, 6, 18, 12],
  cake: [6, 24, 12, 18],
};
export const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
export type Table = {
  shims: Four;
  lean: number;
  load: Point;
  dish: Point | null;
};
export const fresh = (): Table => ({
  shims: [0, 0, 0, 0],
  lean: 0,
  load: { x: 0, y: 0 },
  dish: null,
});
export const cornerUV = (i: Corner) => uv[i] ?? { x: 0, y: 0 };
export const basePoint = (i: Corner) => {
  const p = cornerUV(i);
  return { x: 348 + 89 * p.x + 34 * p.y, y: 262 + 32 * p.y };
};
const four = (f: (i: Corner) => number): Four => [f(0), f(1), f(2), f(3)];
export function supports(kind: Picnic, t: Table) {
  const h = four((i) => stones[kind][i] + t.shims[i]),
    delta = h[0] + h[2] - h[1] - h[3],
    low: [Corner, Corner] = delta >= 0 ? [3, 1] : [2, 0];
  const gap: Four = [0, 0, 0, 0];
  gap[low[0]] = Math.abs(delta) * (1 - t.lean);
  gap[low[1]] = Math.abs(delta) * t.lean;
  return {
    h,
    delta,
    low,
    gap,
    z: four((i) => h[i] + gap[i]),
    flat: Math.abs(delta) < 0.001,
  };
}
export function geometry(kind: Picnic, t: Table) {
  const s = supports(kind, t),
    [a, b, c, d] = s.z,
    m = (a + b + c + d) / 4,
    az = (b + c - a - d) / (4 * 89),
    bz = (c + d - a - b) / (4 * 68);
  // Fix the bearing diagonal in place while the entire wooden frame rocks around it.
  const ux = Math.sqrt(1 - az * az),
    vx = (-az * bz) / ux,
    vy = Math.sqrt(1 - bz * bz - vx * vx),
    sign = s.delta >= 0 ? 1 : -1;
  const yaw =
      Math.atan2(sign * 68, 89) -
      Math.atan2(sign * 68 * vy, 89 * ux + sign * 68 * vx),
    co = Math.cos(yaw),
    si = Math.sin(yaw);
  const u = { x: ux * co, y: ux * si, z: az },
    v = { x: vx * co - vy * si, y: vx * si + vy * co, z: bz };
  const n = {
    x: u.y * v.z - u.z * v.y,
    y: u.z * v.x - u.x * v.z,
    z: u.x * v.y - u.y * v.x,
  };
  const space = (x: number, y: number, offset = 0): V3 => ({
    x: 89 * x * u.x + 68 * y * v.x + offset * n.x,
    y: 89 * x * u.y + 68 * y * v.y + offset * n.y,
    z: m + 89 * x * u.z + 68 * y * v.z + offset * n.z,
  });
  const project = (x: number, y: number, offset = 0): Point => {
    const p = space(x, y, offset);
    return { x: 348 + p.x + 0.5 * p.y, y: 262 + (32 / 68) * p.y - p.z };
  };
  return { ...s, space, project };
}
export const leg = 89;
export function pressTo(kind: Picnic, t: Table, i: Corner) {
  const s = supports(kind, t);
  return s.flat ? t.lean : i === s.low[0] ? 1 : i === s.low[1] ? 0 : t.lean;
}
export function press(kind: Picnic, t: Table, i: Corner, fraction = 1): Table {
  const p = cornerUV(i),
    f = clamp(fraction, 0, 1);
  return {
    ...t,
    lean: t.lean + (pressTo(kind, t, i) - t.lean) * f,
    load: {
      x: t.load.x + (p.x * 0.72 - t.load.x) * f,
      y: t.load.y + (p.y * 0.72 - t.load.y) * f,
    },
  };
}
export function reactions(kind: Picnic, t: Table): Four {
  const s = supports(kind, t),
    { x, y } = t.load;
  if (s.flat)
    return four((i) => {
      const p = cornerUV(i);
      return ((1 + x * p.x) * (1 + y * p.y)) / 4;
    });
  const open = corners.filter((i) => s.gap[i] > 0.0001),
    result: Four = [0, 0, 0, 0];
  if (open.length === 1) {
    const touching = corners.filter((i) => i !== open[0]),
      [i, j, k] = touching;
    if (i !== undefined && j !== undefined && k !== undefined) {
      const a = cornerUV(i),
        b = cornerUV(j),
        c = cornerUV(k),
        den = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
      const p = clamp(
          ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / den,
          0,
          1,
        ),
        q = clamp(
          ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / den,
          0,
          1 - p,
        );
      result[i] = p;
      result[j] = q;
      result[k] = 1 - p - q;
    }
  } else {
    const [i, j] = corners.filter((k) => s.gap[k] <= 0.0001);
    if (i !== undefined && j !== undefined) {
      const p = cornerUV(i);
      result[i] = clamp(0.5 + (x * p.x + y * p.y) / 4, 0, 1);
      result[j] = 1 - result[i];
    }
  }
  return result;
}
export function shim(
  kind: Picnic,
  t: Table,
  i: Corner,
  wanted: number,
  snap = false,
): Table {
  const v = [...t.shims] as Four,
    goal = t.shims[i] - supports(kind, t).delta * (i % 2 === 0 ? 1 : -1);
  v[i] = clamp(
    snap && goal >= 0 && goal <= 24 && Math.abs(goal - wanted) <= 2.5
      ? goal
      : wanted,
    0,
    24,
  );
  const next = { ...t, shims: v };
  const bearings = supports(kind, next);
  if (bearings.flat) return next;
  const load = t.dish ? { x: 0, y: 0 } : t.load;
  const moment = bearings.delta > 0 ? load.y - load.x : load.y + load.x;
  return {
    ...next,
    dish: null,
    load,
    lean: Math.abs(moment) < 0.00001 ? t.lean : moment > 0 ? 1 : 0,
  };
}
export function dishPoint(kind: Picnic, t: Table, p: Point): Point {
  const g = geometry(kind, t),
    o = g.project(0, 0, leg),
    a = g.project(1, 0, leg),
    b = g.project(0, 1, leg),
    ax = a.x - o.x,
    ay = a.y - o.y,
    bx = b.x - o.x,
    by = b.y - o.y,
    d = ax * by - ay * bx;
  return {
    x: ((p.x - o.x) * by - (p.y - o.y) * bx) / d,
    y: (ax * (p.y - o.y) - ay * (p.x - o.x)) / d,
  };
}
export function serve(kind: Picnic, t: Table, at: Point): Table {
  if (!supports(kind, t).flat || Math.abs(at.x) > 1.24 || Math.abs(at.y) > 1.3)
    return t;
  const dish = { x: clamp(at.x, -0.82, 0.82), y: clamp(at.y, -0.73, 0.73) };
  const share = kind === 'tea' ? 0.4 : 0.32;
  return { ...t, dish, load: { x: dish.x * share, y: dish.y * share } };
}
