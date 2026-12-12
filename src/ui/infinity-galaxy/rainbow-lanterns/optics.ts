export type Lamp = 'butterfly' | 'moth';
export interface Point {
  x: number;
  y: number;
}
export interface Glass {
  x: number;
  y: number;
  tilt: number;
}
export interface Bench {
  lamp: Lamp;
  first: Glass;
  second: Glass;
  window: number;
}
export interface Ray {
  colour: string;
  index: number;
  points: Point[];
  faces: number[];
  lens: boolean;
  land: number | null;
}
export const source = { x: 22, y: 108 },
  screenX = 504,
  lensX = 401,
  lensY = 174;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const colours = [
  ['#ff8065', 1.585],
  ['#ffb35e', 1.598],
  ['#ffe686', 1.61],
  ['#9cdc90', 1.624],
  ['#75d9ef', 1.641],
  ['#a5a4ff', 1.663],
] as const;
export function fresh(lamp: Lamp): Bench {
  return {
    lamp,
    first: { x: 149, y: lamp === 'butterfly' ? 67 : 111, tilt: 0 },
    second: { x: 275, y: 161, tilt: 0 },
    window: lamp === 'butterfly' ? 216 : 149,
  };
}
export function triangle(g: Glass): Point[] {
  const a = (g.tilt * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a);
  return [
    { x: 0, y: -55 },
    { x: 29, y: 30 },
    { x: -29, y: 30 },
  ].map((p) => ({ x: g.x + c * p.x - s * p.y, y: g.y + s * p.x + c * p.y }));
}
const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x;
const sub = (a: Point, b: Point) => ({ x: a.x - b.x, y: a.y - b.y });
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;
function norm(a: Point) {
  const n = Math.hypot(a.x, a.y);
  return { x: a.x / n, y: a.y / n };
}
function add(p: Point, d: Point, t: number) {
  return { x: p.x + d.x * t, y: p.y + d.y * t };
}
export function refract(d: Point, edge: Point, from: number, to: number) {
  let normal = norm({ x: -edge.y, y: edge.x });
  if (dot(d, normal) > 0) normal = { x: -normal.x, y: -normal.y };
  const cos = -dot(d, normal),
    ratio = from / to,
    disc = 1 - ratio * ratio * (1 - cos * cos);
  if (disc < 0) return { d: norm(add(d, normal, 2 * cos)), reflected: true };
  const k = ratio * cos - Math.sqrt(disc);
  return {
    d: norm({ x: ratio * d.x + k * normal.x, y: ratio * d.y + k * normal.y }),
    reflected: false,
  };
}
function hit(o: Point, d: Point, corners: Point[]) {
  let best: { p: Point; edge: Point; t: number } | null = null;
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i],
      b = corners[(i + 1) % corners.length];
    if (!a || !b) continue;
    const edge = sub(b, a),
      den = cross(d, edge);
    if (Math.abs(den) < 1e-10) continue;
    const v = sub(a, o),
      t = cross(v, edge) / den,
      u = cross(v, d) / den;
    if (t > 1e-5 && u >= -1e-8 && u <= 1 + 1e-8 && (!best || t < best.t))
      best = { p: add(o, d, t), edge, t };
  }
  return best;
}
function trace(g: Bench, index: number, colour: string): Ray {
  const ray: Ray = {
    colour,
    index,
    points: [source],
    faces: [],
    lens: false,
    land: null,
  };
  let p = source,
    d = { x: 1, y: 0 };
  for (const glass of g.lamp === 'moth' ? [g.first, g.second] : [g.first]) {
    const corners = triangle(glass);
    let inside = false,
      faces = 0;
    for (let i = 0; i < 7; i++) {
      const h = hit(p, d, corners);
      if (!h) break;
      ray.points.push(h.p);
      p = h.p;
      const crossing = refract(
        d,
        h.edge,
        inside ? index : 1,
        inside ? 1 : index,
      );
      d = crossing.d;
      faces++;
      if (!crossing.reflected) {
        inside = !inside;
        if (!inside) break;
      }
    }
    ray.faces.push(faces);
    if (inside) return ray;
  }
  if (d.x <= 0.001) {
    ray.points.push(add(p, d, 640));
    return ray;
  }
  if (g.lamp === 'moth') {
    const at = add(p, d, (lensX - p.x) / d.x);
    if (at.y >= 112 && at.y <= 240) {
      ray.points.push(at);
      ray.lens = true;
      // At the focal plane, parallel rays arrive together regardless of entry height.
      const slope = d.y / d.x - (at.y - lensY) / (screenX - lensX);
      d = norm({ x: 1, y: slope });
      p = at;
    }
  }
  const end = add(p, d, (screenX - p.x) / d.x);
  ray.points.push(end);
  ray.land = end.y;
  return ray;
}
export function light(s: Bench) {
  const rays = colours.map(([colour, ior]) => trace(s, ior, colour));
  const ends = rays.flatMap((r) => (r.land === null ? [] : [r.land]));
  const spread = ends.length ? Math.max(...ends) - Math.min(...ends) : 0;
  const centre = ends.length
    ? ends.reduce((a, b) => a + b) / ends.length
    : s.window;
  const hits = ends.filter((y) => Math.abs(y - s.window) <= 19).length;
  const optical = rays.every(
    (r) =>
      r.faces.every((n) => n >= 2) &&
      r.faces.length === (s.lamp === 'moth' ? 2 : 1) &&
      (s.lamp !== 'moth' || r.lens),
  );
  const ready =
    optical &&
    hits === rays.length &&
    (s.lamp === 'butterfly' ? spread >= 11 : spread <= 0.6);
  return { rays, spread, centre, hits, ready, optical };
}
export function setGlass(
  s: Bench,
  part: 'first' | 'second',
  patch: Partial<Pick<Glass, 'y' | 'tilt'>>,
): Bench {
  const g = s[part];
  return {
    ...s,
    [part]: {
      ...g,
      y: clamp(
        patch.y ?? g.y,
        part === 'first' ? 62 : 116,
        part === 'first' ? 148 : 193,
      ),
      tilt: clamp(
        patch.tilt ?? g.tilt,
        part === 'first' ? -32 : 0,
        part === 'first' ? 32 : 212,
      ),
    },
  };
}
