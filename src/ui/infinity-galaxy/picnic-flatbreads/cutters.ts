import type { Cutter, Point, Shape } from './dough';
// Outline of the two tin cutters, in units of one dough cell. Small quadratic
// arcs join adjacent landmarks. Both the metal rim and material integration
// use the same flattened contour, including lobes, stem, beak and tail.
const rims: Record<Shape, number[][]> = {
  bird: [
    [-2.08, -1.36],
    [-2.37, -1],
    [-2.46, -0.81],
    [-3.14, -0.6],
    [-2.49, -0.35],
    [-2.31, 0.48],
    [-1.88, 1.07],
    [-1.09, 1.55],
    [-0.1, 1.75],
    [0.79, 1.55],
    [1.68, 1.04],
    [2.25, 0.33],
    [3.1, -0.28],
    [2.2, -0.23],
    [2.87, -0.97],
    [1.83, -0.69],
    [2.11, -1.52],
    [1.03, -0.83],
    [0.33, -0.55],
    [-0.27, -0.69],
    [-0.59, -1.28],
    [-1.2, -1.67],
    [-1.72, -1.62],
  ],
  leaf: [
    [-2.85, 1.96],
    [-2.46, 1.3],
    [-2.59, 0.7],
    [-2.79, -0.08],
    [-2.52, -0.65],
    [-1.98, -0.53],
    [-1.63, 0.02],
    [-1.88, -1.07],
    [-1.49, -1.48],
    [-0.93, -1.31],
    [-0.64, -0.52],
    [-0.55, -1.7],
    [-0.07, -2.01],
    [0.4, -1.71],
    [0.48, -1.03],
    [1.13, -2.13],
    [1.71, -2.26],
    [1.83, -1.58],
    [2.58, -1.85],
    [2.89, -1.54],
    [2.47, -0.92],
    [1.82, -0.63],
    [2.71, -0.53],
    [2.72, 0.05],
    [1.84, 0.49],
    [1.08, 0.42],
    [1.65, 0.9],
    [1.36, 1.46],
    [0.5, 1.55],
    [-0.13, 1.21],
    [0.13, 1.78],
    [-0.64, 2.01],
    [-1.62, 1.67],
    [-2.04, 1.6],
    [-2.38, 2.3],
    [-2.89, 2.36],
  ],
};
function smooth(coords: number[][]): Point[] {
  const a = coords.map(([x = 0, y = 0]) => ({ x, y })),
    out: Point[] = [];
  for (let i = 0; i < a.length; i++) {
    const p = a[i],
      before = a[(i + a.length - 1) % a.length],
      after = a[(i + 1) % a.length];
    if (!p || !before || !after) continue;
    const start = { x: (before.x + p.x) / 2, y: (before.y + p.y) / 2 },
      end = { x: (after.x + p.x) / 2, y: (after.y + p.y) / 2 };
    for (let k = 0; k < 6; k++) {
      const t = k / 6,
        s = 1 - t;
      out.push({
        x: s * s * start.x + 2 * s * t * p.x + t * t * end.x,
        y: s * s * start.y + 2 * s * t * p.y + t * t * end.y,
      });
    }
  }
  return out;
}
const templates = { leaf: smooth(rims.leaf), bird: smooth(rims.bird) };
export function contour(shape: Shape, cut: Cutter) {
  return templates[shape].map((p) => {
    let { x, y } = p;
    for (let t = 0; t < cut.quarter; t++) [x, y] = [-y, x];
    return { x: x + cut.x + 0.5, y: y + cut.y + 0.5 };
  });
}
export const outlinePath = (shape: Shape, cut: Cutter) =>
  contour(shape, cut)
    .map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(5) + ' ' + p.y.toFixed(5))
    .join('') + 'Z';
function clip(poly: Point[], axis: 'x' | 'y', at: number, sign: number) {
  const result: Point[] = [];
  let a = poly.at(-1);
  if (!a) return result;
  for (const b of poly) {
    const ain = (a[axis] - at) * sign >= 0,
      bin = (b[axis] - at) * sign >= 0;
    if (ain !== bin) {
      const t = (at - a[axis]) / (b[axis] - a[axis]);
      result.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
    if (bin) result.push(b);
    a = b;
  }
  return result;
}
const origin = { x: 0, y: 0 };
function portions(shape: Shape, quarter: number) {
  const poly = contour(shape, { ...origin, quarter }),
    out = [];
  for (let y = -4; y <= 4; y++)
    for (let x = -4; x <= 4; x++) {
      const inside = clip(
        clip(clip(clip(poly, 'x', x, 1), 'x', x + 1, -1), 'y', y, 1),
        'y',
        y + 1,
        -1,
      );
      let area = 0,
        prev = inside.at(-1);
      for (const p of inside) {
        if (prev) area += prev.x * p.y - prev.y * p.x;
        prev = p;
      }
      const fraction = Math.min(1, Math.abs(area) / 2);
      if (fraction > 1e-8) out.push({ x, y, fraction });
    }
  return out;
}
const footprints = {
  bird: [0, 1, 2, 3].map((q) => portions('bird', q)),
  leaf: [0, 1, 2, 3].map((q) => portions('leaf', q)),
};
export function stencil(shape: Shape, cut: Cutter) {
  return (footprints[shape][cut.quarter] ?? []).map((p) => ({
    x: p.x + cut.x,
    y: p.y + cut.y,
    fraction: p.fraction,
  }));
}
