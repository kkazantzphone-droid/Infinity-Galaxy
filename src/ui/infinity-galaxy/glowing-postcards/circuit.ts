import {
  distance,
  layout,
  pads,
  type Card,
  type Pad,
  type Point,
  type Strip,
} from './foil';
type Segment = {
  a: Point;
  b: Point;
  strip: number;
  index: number;
  start: number;
  length: number;
};
const cross = (x1: number, y1: number, x2: number, y2: number) =>
  x1 * y2 - y1 * x2;
function projection(p: Point, a: Point, b: Point) {
  const x = b.x - a.x,
    y = b.y - a.y,
    px = p.x - a.x,
    py = p.y - a.y;
  if (Math.abs(cross(x, y, px, py)) > 0.001) return null;
  const at = (px * x + py * y) / (x * x + y * y);
  return at >= 0 && at <= 1 ? at : null;
}
function intersections(a: Segment, b: Segment): [number, number][] {
  const dx = a.b.x - a.a.x,
    dy = a.b.y - a.a.y,
    sx = b.b.x - b.a.x,
    sy = b.b.y - b.a.y,
    x = b.a.x - a.a.x,
    y = b.a.y - a.a.y;
  const det = cross(dx, dy, sx, sy);
  if (Math.abs(det) > 0.00001) {
    const t = cross(x, y, sx, sy) / det,
      u = cross(x, y, dx, dy) / det;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [[t, u]] : [];
  }
  const output: [number, number][] = [];
  for (const [p, t] of [
    [a.a, 0],
    [a.b, 1],
  ] as const) {
    const u = projection(p, b.a, b.b);
    if (u !== null) output.push([t, u]);
  }
  for (const [p, u] of [
    [b.a, 0],
    [b.b, 1],
  ] as const) {
    const t = projection(p, a.a, a.b);
    if (t !== null) output.push([t, u]);
  }
  return output;
}
const key = (p: Point) => Math.round(p.x * 1000) + ',' + Math.round(p.y * 1000);
type Edge = { to: string; conductance: number };
// Split the foil at every real contact. The resistance of each resulting run
// is proportional to the distance current travels along the child's ribbon.
export function circuit(card: Card, strips: Strip[]) {
  const at = layout(card),
    marks = strips.map((s) => [
      { at: 0, key: key(at[s.from]) },
      { at: s.length, key: key(at[s.to]) },
    ]);
  const segments: Segment[] = [];
  for (const [k, s] of strips.entries()) {
    let prev = at[s.from],
      start = 0;
    for (const [index, b] of s.points.slice(1).entries()) {
      const len = distance(prev, b);
      if (len > 0)
        segments.push({ a: prev, b, strip: k, index, start, length: len });
      start += len;
      prev = b;
    }
  }
  for (const [i, a] of segments.entries()) {
    for (const id of pads) {
      const t = projection(at[id], a.a, a.b);
      if (t !== null)
        marks[a.strip]?.push({ at: a.start + t * a.length, key: key(at[id]) });
    }
    for (const b of segments.slice(i + 1)) {
      if (a.strip === b.strip && Math.abs(a.index - b.index) <= 1) continue;
      for (const [t, u] of intersections(a, b)) {
        const k = key({
          x: a.a.x + (a.b.x - a.a.x) * t,
          y: a.a.y + (a.b.y - a.a.y) * t,
        });
        marks[a.strip]?.push({ at: a.start + t * a.length, key: k });
        marks[b.strip]?.push({ at: b.start + u * b.length, key: k });
      }
    }
  }
  const graph = new Map<string, Edge[]>();
  const connect = (from: string, to: string, g: number) => {
    const edges = graph.get(from) ?? [];
    edges.push({ to, conductance: g });
    graph.set(from, edges);
  };
  for (const chain of marks) {
    chain.sort((a, b) => a.at - b.at);
    let prev = chain[0];
    for (const m of chain.slice(1)) {
      if (prev && prev.key !== m.key && m.at - prev.at > 0.001) {
        const g = 1 / (0.025 * (m.at - prev.at));
        connect(prev.key, m.key, g);
        connect(m.key, prev.key, g);
      }
      prev = m;
    }
  }
  const source = key(at.seed),
    output = key(at.lamp),
    reachable = new Set([source]);
  for (const node of reachable) {
    for (const edge of graph.get(node) ?? []) reachable.add(edge.to);
  }
  const livePads = new Set<Pad>(pads.filter((p) => reachable.has(key(at[p]))));
  if (!reachable.has(output))
    return { connected: false, conductance: 0, glow: 0, livePads };
  // Hold the contacts at fixed potentials and balance the currents in each
  // junction. These cards have only a handful of junctions, including crosses.
  const voltage = new Map<string, number>();
  for (const node of reachable) voltage.set(node, node === source ? 1 : 0);
  for (let pass = 0; pass < 150; pass++) {
    let change = 0;
    for (const node of reachable) {
      if (node === source || node === output) continue;
      let sum = 0,
        total = 0;
      for (const edge of graph.get(node) ?? []) {
        sum += (voltage.get(edge.to) ?? 0) * edge.conductance;
        total += edge.conductance;
      }
      if (!total) continue;
      const v = sum / total;
      change = Math.max(change, Math.abs((voltage.get(node) ?? 0) - v));
      voltage.set(node, v);
    }
    if (change < 0.0000001) break;
  }
  let conductance = 0;
  for (const edge of graph.get(output) ?? [])
    conductance += (voltage.get(edge.to) ?? 0) * edge.conductance;
  return {
    connected: true,
    conductance,
    glow: conductance / (conductance + 0.13),
    livePads,
  };
}
