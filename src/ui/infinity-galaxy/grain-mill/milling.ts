export type Seed = 'gold' | 'red';
export type Guest = 'robin' | 'baker';
export type Point = { x: number; y: number };
export const shaftX = 352,
  bed = 247,
  passTurn = 270;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const hub = (gap: number): Point => ({ x: shaftX, y: 196 - gap });
export const knob = (angle: number, gap: number): Point => ({
  x: shaftX + 82 * Math.cos((angle * Math.PI) / 180),
  y: hub(gap).y + 21 * Math.sin((angle * Math.PI) / 180),
});
export const knobAngle = (p: Point, gap: number) =>
  (Math.atan2((p.y - hub(gap).y) / 21, (p.x - shaftX) / 82) * 180) / Math.PI;
export const deltaAngle = (a: number, b: number) => ((b - a + 540) % 360) - 180;
export const scaleY = (gap: number) => 230 - ((gap - 2) * 72) / 13;
export const gapAtY = (y: number) => clamp(2 + ((230 - y) * 13) / 72, 2, 15);
export type Particle = { id: string; size: number; level: number };
export type Batch = {
  seed: Seed;
  pieces: Particle[];
  passes: number;
  gaps: number[];
};
export type State = {
  angle: number;
  gap: number;
  progress: number;
  mode: 'mill' | 'output' | 'empty';
  batch: Batch;
  bowls: Partial<Record<Guest, Batch>>;
  order: Guest[];
  note:
    | 'start'
    | 'loaded'
    | 'turn'
    | 'gap'
    | 'whole'
    | 'cracked'
    | 'powder'
    | 'between'
    | 'refeed'
    | 'fineBird'
    | 'one'
    | 'both';
};
export function raw(seed: Seed): Batch {
  return {
    seed,
    pieces: [{ id: 'k', size: seed === 'gold' ? 13.2 : 14, level: 0 }],
    passes: 0,
    gaps: [],
  };
}
export const opening = (): State => ({
  angle: -40,
  gap: 15,
  progress: 0,
  mode: 'mill',
  batch: raw('gold'),
  bowls: {},
  order: [],
  note: 'start',
});
export const mouth = { x: 254, y: 231 };
export function clearance(x: number, gap: number) {
  return gap + (16 - gap) * clamp((385 - x) / 120, 0, 1);
}
export const front = (p: number) =>
  268 + (410 * p) / passTurn + Math.max(0, p - 200) * 1.7;
export function seedPoints(p: Particle): Point[] {
  const a =
    p.level === 0
      ? [
          [-0.54, 0],
          [-0.44, -0.33],
          [-0.15, -0.5],
          [0.23, -0.44],
          [0.49, -0.19],
          [0.54, 0.08],
          [0.34, 0.4],
          [0, 0.5],
          [-0.31, 0.38],
        ]
      : p.id.endsWith('b')
        ? [
            [-0.5, -0.32],
            [-0.14, -0.5],
            [0.54, -0.27],
            [0.49, 0.18],
            [0.15, 0.5],
            [-0.4, 0.28],
          ]
        : [
            [-0.46, -0.17],
            [-0.3, -0.5],
            [0.32, -0.4],
            [0.57, 0.14],
            [0.1, 0.5],
            [-0.38, 0.29],
          ];
  let area = 0;
  for (let i = 0; i < a.length; i++) {
    const u = a[i],
      v = a[(i + 1) % a.length];
    if (u && v) area += (u[0] ?? 0) * (v[1] ?? 0) - (u[1] ?? 0) * (v[0] ?? 0);
  }
  const factor = 1.6 / Math.abs(area);
  return a.map(([x = 0, y = 0]) => ({ x: x * factor * p.size, y: y * p.size }));
}
export const outline = (p: Particle) =>
  seedPoints(p)
    .map((v) => v.x + ',' + v.y)
    .join(' ');
export function colour(seed: Seed, p: Particle) {
  const whole = seed === 'gold' ? [197, 129, 53] : [154, 70, 53],
    inner = seed === 'gold' ? [255, 235, 180] : [250, 218, 191];
  const exposure = clamp(1 - p.size / (seed === 'gold' ? 13.2 : 14), 0, 1);
  return (
    'rgb(' +
    whole
      .map((v, i) => Math.round(v + ((inner[i] ?? v) - v) * exposure))
      .join(',') +
    ')'
  );
}
function extents(p: Particle) {
  const xs = seedPoints(p).map((v) => v.x);
  return { left: Math.min(...xs), right: Math.max(...xs) };
}
export function line(pieces: Particle[], tip: number) {
  let x = tip;
  return pieces.map((p) => {
    const edge = extents(p),
      center = x - edge.right;
    x = center + edge.left - 0.6;
    return { p, x: center, leading: center + edge.right };
  });
}
// A pair of new fragments has the same total cross-sectional area as its parent.
function split(p: Particle): Particle[] {
  const f = (p.id.endsWith('b') ? 0.54 : 0.45) + (p.level % 3) * 0.008;
  return [f, 1 - f].map((share, i) => ({
    id: p.id + (i ? 'b' : 'a'),
    size: p.size * Math.sqrt(share),
    level: p.level + 1,
  }));
}
function underStone(pieces: Particle[], tip: number, gap: number) {
  let next = pieces;
  for (let n = 0; n < 12; n++) {
    let cut = false;
    const result: Particle[] = [];
    for (const a of line(next, tip)) {
      if (
        a.x <= 450 &&
        a.p.size > clearance(Math.min(a.leading, 450), gap) + 1e-8
      ) {
        result.push(...split(a.p));
        cut = true;
      } else result.push(a.p);
    }
    if (!cut) return next;
    next = result;
  }
  return next;
}
export function actual(s: State) {
  if (s.mode !== 'mill') return s.gap;
  let required = s.gap;
  for (const a of line(s.batch.pieces, front(s.progress))) {
    if (a.x > 450) continue;
    const t = clamp((Math.min(a.leading, 450) - 265) / 120, 0, 1);
    if (t > 0.0001)
      required = Math.max(required, (a.p.size - 16 * (1 - t)) / t);
  }
  return clamp(required, s.gap, 15);
}
export function food(b: Batch) {
  if (b.pieces.every((p) => p.level === 0)) return 'whole';
  const largest = Math.max(...b.pieces.map((p) => p.size));
  if (largest <= 4.25) return 'powder';
  if (largest <= 10.5 && largest >= 4.7) return 'cracked';
  return 'between';
}
export function resize(s: State, gap: number): State {
  return { ...s, gap: clamp(gap, 2, 15), note: 'gap' };
}
export function turn(s: State, da: number): State {
  if (!Number.isFinite(da) || Math.abs(da) < 1e-5) return s;
  const angle = s.angle + da;
  if (s.mode !== 'mill') return { ...s, angle };
  const end = Math.min(passTurn, s.progress + Math.abs(da));
  let progress = s.progress,
    pieces = s.batch.pieces;
  while (progress < end) {
    progress = Math.min(end, progress + 1.5);
    pieces = underStone(pieces, front(progress), s.gap);
  }
  const done = end === passTurn;
  const batch = {
    ...s.batch,
    pieces,
    passes: s.batch.passes + (done ? 1 : 0),
    gaps: done ? [...s.batch.gaps, s.gap] : s.batch.gaps,
  };
  return {
    ...s,
    angle,
    progress: end,
    batch,
    mode: done ? 'output' : 'mill',
    note: done ? food(batch) : 'turn',
  };
}
export function load(s: State, seed: Seed): State {
  return s.mode === 'mill' && s.progress > 0
    ? s
    : { ...s, mode: 'mill', batch: raw(seed), progress: 0, note: 'loaded' };
}
export function refeed(s: State): State {
  return s.mode === 'output'
    ? { ...s, mode: 'mill', progress: 0, note: 'refeed' }
    : s;
}
export function serve(s: State, g: Guest): State {
  if (s.mode !== 'output' || s.bowls[g]) return s;
  const f = food(s.batch);
  if ((g === 'robin' && f !== 'cracked') || (g === 'baker' && f !== 'powder'))
    return { ...s, note: g === 'robin' && f === 'powder' ? 'fineBird' : f };
  const order = [...s.order, g];
  return {
    ...s,
    bowls: { ...s.bowls, [g]: s.batch },
    order,
    mode: 'empty',
    note: order.length === 2 ? 'both' : 'one',
  };
}
export function pockets(b: Batch) {
  const rows: { parts: { p: Particle; x: number }[]; w: number; h: number }[] =
    [];
  let row = { parts: [] as { p: Particle; x: number }[], w: 0, h: 0 };
  rows.push(row);
  for (const p of b.pieces) {
    const e = extents(p),
      w = e.right - e.left;
    if (row.parts.length && row.w + w > 32) {
      row = { parts: [], w: 0, h: 0 };
      rows.push(row);
    }
    row.parts.push({ p, x: row.w - e.left });
    row.w += w + 0.72;
    row.h = Math.max(row.h, p.size);
  }
  let y = -rows.reduce((total, r) => total + r.h + 0.35, 0) / 2;
  return rows.flatMap((r) => {
    const at = y + r.h / 2;
    y += r.h + 0.35;
    return r.parts.map((p) => ({ p: p.p, x: p.x - r.w / 2, y: at }));
  });
}
export const bowl = { x: 512, y: 306 };
export function working(s: State) {
  const slots = pockets(s.batch);
  return line(s.batch.pieces, front(s.progress)).map((a, i) => {
    const slot = slots[i] ?? { x: 0, y: 0 };
    if (a.x <= 450) return { ...a, y: bed - a.p.size / 2, scale: 1 };
    if (a.x <= 492)
      return { ...a, y: bed + (a.x - 450) * 0.55 - a.p.size / 2, scale: 1 };
    const t = clamp((a.x - 492) / 40, 0, 1),
      baseY = bed + 42 * 0.55 - a.p.size / 2;
    return {
      ...a,
      x: 492 + (bowl.x + 1.7 * slot.x - 492) * t,
      y: baseY + (bowl.y + 1.7 * slot.y - baseY) * t * t,
      scale: 1 + t * 0.7,
    };
  });
}
