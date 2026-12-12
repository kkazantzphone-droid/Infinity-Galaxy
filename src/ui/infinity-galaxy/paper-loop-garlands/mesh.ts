import { paperPoint, type Paper, type Point, type Side } from './loops';
type Triangle = { path: string; texture: string; front: boolean };
export interface Face {
  index: number;
  side: Side;
  u: number;
  depth: number;
  triangles: Triangle[];
  edge: string;
  middle: string;
}
const xy = (p: Point) => p.x.toFixed(2) + ' ' + p.y.toFixed(2);
const line = (a: Point, b: Point) => 'M' + xy(a) + 'L' + xy(b);
function triangle(
  a: Point,
  b: Point,
  c: Point,
  hx: Point,
  hy: Point,
  du: number,
  dv: number,
  u: number,
  v: number,
) {
  const ax = hx.x / du,
    ay = hx.y / du,
    bx = hy.x / dv,
    by = hy.y / dv;
  const m = [ax, ay, bx, by, a.x - ax * u - bx * v, a.y - ay * u - by * v];
  return {
    path: line(a, b) + 'L' + xy(c) + 'Z',
    texture: 'matrix(' + m.map((n) => n.toFixed(4)).join(' ') + ')',
    front: ax * by - ay * bx < 0,
  };
}
const minus = (p: Point, q: Point) => ({
  x: p.x - q.x,
  y: p.y - q.y,
  z: p.z - q.z,
});
export const pieces = 40;
export function mesh(s: Paper): Face[] {
  const faces: Face[] = [];
  for (let i = 0; i < pieces; i++)
    for (const side of [-1, 1] as const) {
      const u = i / pieces,
        u1 = (i + 1) / pieces,
        lo = side < 0 ? -1 : 0,
        hi = side < 0 ? 0 : 1;
      const a = paperPoint(s, u, lo, side),
        b = paperPoint(s, u1, lo, side),
        c = paperPoint(s, u1, hi, side),
        d = paperPoint(s, u, hi, side);
      const uStep = 1 / pieces,
        t0 = (lo + 1) / 2;
      const triangles = [
        triangle(a, b, c, minus(b, a), minus(c, b), uStep, 0.5, u, t0),
        triangle(a, c, d, minus(c, d), minus(d, a), uStep, 0.5, u, t0),
      ];
      faces.push({
        index: i,
        side,
        u,
        depth: (a.z + b.z + c.z + d.z) / 4,
        triangles,
        edge: side < 0 ? line(a, b) : line(d, c),
        middle: side < 0 ? line(d, c) : line(a, b),
      });
    }
  return faces.sort((a, b) => a.depth - b.depth);
}
