export type Colour = 'berry' | 'river';
export type Shape = 'point' | 'side';
export type Paper = {
  colour: Colour;
  shape: Shape;
  flip: boolean;
  edge: boolean;
  turns: number;
};
export const limit = 6,
  core = 12,
  thickness = 4;
const circle = 2 * Math.PI;
// A sub-pixel turn at the wooden stop should leave the strip fully free.
export const clampTurns = (n: number) =>
  n < 0.001 ? 0 : n > limit - 0.001 ? limit : n;
export const blank = (colour: Colour): Paper => ({
  colour,
  shape: 'point',
  flip: false,
  edge: false,
  turns: 0,
});
export function lengthAt(turns: number) {
  const turn = clampTurns(turns),
    n = Math.floor(turn);
  return (
    circle *
    (n * core +
      (thickness * n * n) / 2 +
      (turn - n) * (core + thickness * (n + 0.5)))
  );
}
export const stock = lengthAt(limit);
export const remaining = (turns: number) => stock - lengthAt(turns);
export function span(p: Paper, distance: number): [number, number] {
  const q = Math.max(0, Math.min(1, distance / stock)),
    half = (124 - 106 * q) / 2;
  const centre = (p.flip ? -1 : 1) * (p.shape === 'side' ? 53 : 9) * q;
  return [centre - half, centre + half];
}
export const pigment = {
  berry: ['#c53564', '#f4ac83', '#7a234e', '#e66c85'],
  river: ['#1a668e', '#72c8c0', '#243f76', '#43a0b2'],
};
export function print(p: Paper, distance: number) {
  const band = Math.min(15, Math.floor((16 * distance) / stock));
  return pigment[p.colour][band % 4] ?? '#e66c85';
}
export function deltaAngle(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from)) / circle;
}
type Point = [number, number];
export type Panel = {
  path: string;
  edge: string;
  motif: string;
  fill: string;
  start: number;
  end: number;
  depth: number;
  layer: number;
};
const polygon = (points: Point[]) =>
  points
    .map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(3) + ' ' + y.toFixed(3))
    .join(' ') + 'Z';
const axial = (p: Paper, s: number, u: number) => {
  const [l, r] = span(p, s);
  return l + (r - l) * u;
};
function panel(
  p: Paper,
  s0: number,
  s1: number,
  y0: number,
  y1: number,
  depth: number,
  layer: number,
): Panel {
  const edge = p.edge ? 0.92 : 0.08;
  const quad = (l: number, r: number) =>
    polygon([
      [axial(p, s0, l), y0],
      [axial(p, s0, r), y0],
      [axial(p, s1, r), y1],
      [axial(p, s1, l), y1],
    ]);
  const mid = (s0 + s1) / 2;
  // A second narrow line alternates in the printed margin along the original strip.
  const motif =
    Math.floor(mid / (stock / 32)) % 2 === 0
      ? quad(p.edge ? 0.77 : 0.18, p.edge ? 0.83 : 0.24)
      : '';
  return {
    path: quad(0, 1),
    edge: quad(edge - 0.035, edge + 0.035),
    motif,
    fill: print(p, mid),
    start: s0,
    end: s1,
    depth,
    layer,
  };
}
function materialCuts(start: number, end: number) {
  const pts = [start];
  for (let i = 1; i < 32; i++) {
    const at = (stock * i) / 32;
    if (at > start + 1e-8 && at < end - 1e-8) pts.push(at);
  }
  pts.push(end);
  return pts;
}
export function loose(p: Paper) {
  const start = lengthAt(p.turns);
  if (stock - start < 1e-7) return [];
  const cuts = materialCuts(start, stock);
  let a = start;
  return cuts.slice(1).map((b) => {
    const piece = panel(
      p,
      a,
      b,
      (a - start) * 0.207,
      (b - start) * 0.207,
      100,
      0,
    );
    a = b;
    return piece;
  });
}
export function wound(p: Paper) {
  const t = clampTurns(p.turns);
  const patches: Panel[] = [];
  // Each sheet runs once around the layer beneath it. Split at pigment changes and
  // both projected limbs of the turning cylinder, so its physical outline stays exact.
  for (let k = 0; k < Math.ceil(t); k++) {
    const stop = Math.min(k + 1, t),
      turnLength = lengthAt(k + 1) - lengthAt(k);
    const cuts = new Set([k, stop]);
    for (let i = 1; i < 24; i++) {
      const u = k + i / 24;
      if (u < stop) cuts.add(u);
    }
    for (const limb of [0.25, 0.75]) {
      const u = k + ((t + limb) % 1);
      if (u > k && u < stop) cuts.add(u);
    }
    for (const s of materialCuts(lengthAt(k), lengthAt(stop)).slice(1, -1))
      cuts.add(k + (s - lengthAt(k)) / turnLength);
    const turns = [...cuts].sort((a, b) => a - b),
      radius = core + thickness * (k + 1);
    for (let i = 1; i < turns.length; i++) {
      const a = turns[i - 1],
        b = turns[i];
      if (a === undefined || b === undefined || b - a < 1e-7) continue;
      const y = (u: number) => radius * Math.sin(circle * (u - t));
      const z = radius * Math.cos(circle * ((a + b) / 2 - t));
      patches.push(panel(p, lengthAt(a), lengthAt(b), y(a), y(b), z, k + 1));
    }
  }
  return patches.sort((a, b) => a.depth - b.depth);
}
export const canSeal = (p: Paper) => p.turns >= 3 - 1e-8;
