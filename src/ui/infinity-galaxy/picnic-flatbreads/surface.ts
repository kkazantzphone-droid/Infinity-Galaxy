import { cell, height, width, type Point, type Sheet } from './dough';
export const origin = { x: 54, y: 98 },
  scale = 12;
export const world = (x: number, y: number) =>
  'translate(' +
  (origin.x + (x + 0.5) * scale) +
  ' ' +
  (origin.y + (y + 0.5) * scale) +
  ')';
/** Interpolate the height field between cells; taking an isoline through each
 * triangle gives a continuous edge on both sides of the rolling pin. */
export function surfacePath(sheet: Sheet, level: number) {
  type Vertex = Point & { v: number };
  const points = new Map<string, Point>(),
    edges = new Map<string, Set<string>>();
  const key = (p: Point) =>
    Math.round(p.x * 100000) + ',' + Math.round(p.y * 100000);
  function edge(a: Point, b: Point) {
    const ka = key(a),
      kb = key(b);
    if (ka === kb) return;
    points.set(ka, a);
    points.set(kb, b);
    for (const [u, v] of [
      [ka, kb],
      [kb, ka],
    ] as const) {
      const s = edges.get(u) ?? new Set<string>();
      s.add(v);
      edges.set(u, s);
    }
  }
  function triangle(v: Vertex[]) {
    const pair: Point[] = [];
    let a = v.at(-1);
    for (const b of v) {
      if (a && a.v >= level !== b.v >= level) {
        const t = (level - a.v) / (b.v - a.v);
        pair.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
      a = b;
    }
    if (pair[0] && pair[1]) edge(pair[0], pair[1]);
  }
  function sample(x: number, y: number): Vertex {
    return {
      x: x + 0.5,
      y: y + 0.5,
      v:
        x < 0 || y < 0 || x >= width || y >= height
          ? 0
          : (sheet.dough[cell(x, y)] ?? 0),
    };
  }
  for (let y = -1; y < height; y++)
    for (let x = -1; x < width; x++) {
      const a = sample(x, y),
        b = sample(x + 1, y),
        c = sample(x + 1, y + 1),
        d = sample(x, y + 1);
      triangle([a, b, c]);
      triangle([a, c, d]);
    }
  const result: string[] = [];
  const xy = (p: Point) => p.x.toFixed(3) + ' ' + p.y.toFixed(3);
  while (edges.size) {
    const first = edges.keys().next().value;
    if (first === undefined) break;
    const poly: Point[] = [];
    let u = first;
    do {
      const at = points.get(u),
        s = edges.get(u),
        v = s?.values().next().value;
      if (!at || v === undefined) {
        edges.delete(u);
        break;
      }
      poly.push(at);
      s?.delete(v);
      if (!s?.size) edges.delete(u);
      const back = edges.get(v);
      back?.delete(u);
      if (!back?.size) edges.delete(v);
      u = v;
    } while (u !== first);
    if (poly.length < 3) continue;
    const last = poly.at(-1),
      start = poly[0];
    if (!last || !start) continue;
    const mid = (a: Point, b: Point) => ({
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
    });
    const cmds = ['M' + xy(mid(last, start))];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length];
      if (a && b) cmds.push('Q' + xy(a) + ' ' + xy(mid(a, b)));
    }
    result.push(cmds.join('') + 'Z');
  }
  return result.join('');
}
