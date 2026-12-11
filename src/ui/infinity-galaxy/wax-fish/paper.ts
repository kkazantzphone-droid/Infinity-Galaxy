import shapes from './paper-shapes.json';
export const width = 144,
  height = 80;
export type Face = 0 | 1;
export type Tool = 'wax' | 'wash' | 'sponge';
export type Ink = 'coral' | 'blue' | 'teal';
export type Point = { x: number; y: number };
export type Mark = { tool: Tool; ink: Ink; path: Point[] };
export type Flag = { face: Face; marks: Mark[] };
export const pigments: Record<Ink, [number, number, number]> = {
  coral: [0.1, 1.08, 0.82],
  blue: [1.24, 0.76, 0.1],
  teal: [1.12, 0.14, 0.45],
};
export const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));
export const mask = shapes.map((rows) => {
  const paper = new Uint8Array(width * height);
  rows.forEach((runs, y) => {
    for (let i = 0; i < runs.length; i += 2) {
      const l = runs[i] ?? 0,
        r = runs[i + 1] ?? l;
      paper.fill(1, y * width + l, y * width + r);
    }
  });
  return paper;
});
export const inside = (face: Face, p: Point) =>
  p.x >= 0 &&
  p.x < width &&
  p.y >= 0 &&
  p.y < height &&
  mask[face]?.[Math.floor(p.y) * width + Math.floor(p.x)] === 1;
export const radius = { wax: 4.7, wash: 11, sponge: 9.5 };
export function segmentDistance(x: number, y: number, a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    length = dx * dx + dy * dy;
  const t = length
    ? clamp(((x - a.x) * dx + (y - a.y) * dy) / length, 0, 1)
    : 0;
  return Math.hypot(x - a.x - t * dx, y - a.y - t * dy);
}
export function coverage(face: Face, mark: Mark) {
  const map = new Float32Array(width * height),
    span = radius[mark.tool];
  mark.path.forEach((b, k) => {
    const a = mark.path[Math.max(0, k - 1)] ?? b;
    const minX = Math.max(0, Math.floor(Math.min(a.x, b.x) - span)),
      maxX = Math.min(width - 1, Math.ceil(Math.max(a.x, b.x) + span));
    const minY = Math.max(0, Math.floor(Math.min(a.y, b.y) - span)),
      maxY = Math.min(height - 1, Math.ceil(Math.max(a.y, b.y) + span));
    for (let y = minY; y <= maxY; y++)
      for (let x = minX; x <= maxX; x++) {
        const i = y * width + x;
        if (!mask[face]?.[i]) continue;
        const d = segmentDistance(x + 0.5, y + 0.5, a, b);
        const f = clamp((1 - d / span) * 3.2, 0, 1);
        map[i] = Math.max(map[i] ?? 0, f * f * (3 - 2 * f));
      }
  });
  return map;
}
type Layers = { wax: Float32Array; dye: Float32Array; resist: Float32Array };
export function field(face: Face, marks: Mark[], under?: Layers) {
  const wax = under?.wax.slice() ?? new Float32Array(width * height),
    dye = under?.dye.slice() ?? new Float32Array(width * height * 3),
    resist = under?.resist.slice() ?? new Float32Array(width * height);
  for (const mark of marks) {
    const touch = coverage(face, mark);
    for (let i = 0; i < touch.length; i++) {
      const t = touch[i] ?? 0;
      if (!t) continue;
      const prior = wax[i] ?? 0,
        open = (1 - prior) * t;
      if (mark.tool === 'wax') wax[i] = prior + (1 - prior) * t;
      else if (mark.tool === 'wash') {
        resist[i] = Math.max(resist[i] ?? 0, t * prior);
        for (let c = 0; c < 3; c++) {
          const a = i * 3 + c;
          dye[a] = Math.min(
            3.2,
            (dye[a] ?? 0) + open * (pigments[mark.ink][c] ?? 0),
          );
        }
      } else {
        for (let c = 0; c < 3; c++) {
          const a = i * 3 + c;
          dye[a] = (dye[a] ?? 0) * (1 - open * 0.94);
        }
      }
    }
  }
  let waxed = 0,
    coloured = 0,
    beads = 0;
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < wax.length; i++) {
    const w = wax[i] ?? 0,
      blocked = resist[i] ?? 0;
    const r = dye[i * 3] ?? 0,
      g = dye[i * 3 + 1] ?? 0,
      b = dye[i * 3 + 2] ?? 0;
    if (w > 0.6) waxed++;
    if (r + g + b > 0.6) coloured++;
    if (blocked > 0.65) beads++;
    if (!mask[face]?.[i] || (!w && !r && !g && !b)) continue;
    const grain = 0.96 + 0.04 * Math.sin(i * 21.783);
    pixels[4 * i] = Math.round(255 * Math.exp(-r * grain));
    pixels[4 * i + 1] = Math.round((255 - 8 * w) * Math.exp(-g * grain));
    pixels[4 * i + 2] = Math.round((255 - 29 * w) * Math.exp(-b * grain));
    pixels[4 * i + 3] = 255;
  }
  return {
    wax,
    dye,
    resist,
    pixels,
    waxed,
    coloured,
    beads,
    ready: waxed >= 14 && coloured >= 35 && beads >= 12,
  };
}
export function appendPoint(path: Point[], p: Point) {
  const point = {
    x: clamp(p.x, -16, width + 16),
    y: clamp(p.y, -16, height + 16),
  };
  const last = path.at(-1);
  return last && Math.hypot(point.x - last.x, point.y - last.y) < 0.45
    ? path
    : [...path, point];
}
