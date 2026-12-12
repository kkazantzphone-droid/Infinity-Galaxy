export type P = { x: number; y: number };
export type Dish = 'flower' | 'fern';
export type Grain = P & { ids: number[]; work: number };
export type Mark = { x: number; y: number; angle: number };
export type Phase = 'churn' | 'pat' | 'stamp';
export type Batch = {
  dish: Dish;
  phase: Phase;
  grains: Grain[];
  milk: Grain[];
  paddle: P;
  lanes: P[][];
  left: number;
  right: number;
  touched: [boolean, boolean];
  hull: P[];
  origin: P;
  marks: Mark[];
  angle: number;
};
export const CY = 210,
  K = 0.46,
  OPEN_L = 192,
  OPEN_R = 492;
export const clamp = (n: number, l: number, h: number) =>
  Math.max(l, Math.min(h, n));
export const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
export const radius = (g: Grain) => 4.5 * Math.cbrt(g.ids.length);
export const quantity = (gs: Grain[]) =>
  gs.reduce((m, g) => m + g.ids.length, 0);
export const gold = (t: Batch) => t.grains.filter((g) => g.ids.length > 1);
export function fresh(dish: Dish): Batch {
  const grains = Array.from({ length: 24 }, (_, i) => ({
    ids: [i],
    work: 0,
    x: 243 + (i % 8) * 26 + (Math.floor(i / 8) % 2) * 4,
    y:
      160 +
      Math.floor(i / 8) * 50 +
      ((i * 7 + (dish === 'fern' ? 3 : 0)) % 9) -
      4,
  }));
  return {
    dish,
    phase: 'churn',
    grains,
    milk: [],
    paddle: { x: 218, y: 210 },
    lanes: [],
    left: OPEN_L,
    right: OPEN_R,
    touched: [false, false],
    hull: [],
    origin: { x: 342, y: 210 },
    marks: [],
    angle: 0,
  };
}
export function beginStroke(t: Batch): Batch {
  return t.phase === 'churn' ? { ...t, lanes: [...t.lanes, [t.paddle]] } : t;
}
function stirStep(grains: Grain[], p: P, dx: number, dy: number) {
  const ds = Math.hypot(dx, dy);
  const moved = grains.map((g) => {
    const r = radius(g);
    if (((g.x - p.x) / (22 + r)) ** 2 + ((g.y - p.y) / (15 + r)) ** 2 > 1)
      return g;
    const mobility = g.ids.length === 1 ? 0.93 : 0.38 / Math.cbrt(g.ids.length);
    return {
      ...g,
      x: clamp(g.x + dx * mobility, 211 + r, 475 - r),
      y: clamp(g.y + dy * mobility, 122 + r, 298 - r),
      work: g.work + ds,
    };
  });
  // Only two worked surfaces which actually meet can join. A developed grain keeps its identity.
  for (let i = 0; i < moved.length; i++) {
    let a: Grain | undefined = moved[i];
    if (!a || a.work < 9) continue;
    for (let j = i + 1; j < moved.length; j++) {
      const b = moved[j];
      if (
        !b ||
        a.ids.length + b.ids.length > 4 ||
        b.work < 9 ||
        dist(a, b) > radius(a) + radius(b)
      )
        continue;
      const m: number = a.ids.length,
        n = b.ids.length;
      a = {
        ids: [...a.ids, ...b.ids].sort((x, y) => x - y),
        x: (a.x * m + b.x * n) / (m + n),
        y: (a.y * m + b.y * n) / (m + n),
        work: (a.work * m + b.work * n) / (m + n),
      };
      moved[i] = a;
      moved.splice(j, 1);
      j--;
    }
  }
  return moved;
}
export function sweep(t: Batch, target: P): Batch {
  if (t.phase !== 'churn') return t;
  const p = { x: clamp(target.x, 211, 473), y: clamp(target.y, 136, 278) },
    d = dist(t.paddle, p);
  if (d < 0.0001) return t;
  const n = Math.ceil(d / 1.5),
    dx = (p.x - t.paddle.x) / n,
    dy = (p.y - t.paddle.y) / n;
  let grains = t.grains;
  for (let k = 1; k <= n; k++)
    grains = stirStep(
      grains,
      { x: t.paddle.x + k * dx, y: t.paddle.y + k * dy },
      dx,
      dy,
    );
  const last = t.lanes.at(-1) ?? [t.paddle];
  return {
    ...t,
    paddle: p,
    grains,
    lanes: [...t.lanes.slice(0, -1), [...last, p]],
  };
}
export function drain(t: Batch): Batch {
  const grains = gold(t);
  return t.phase === 'churn' && quantity(grains) >= 4
    ? {
        ...t,
        phase: 'pat',
        grains,
        milk: t.grains.filter((g) => g.ids.length === 1),
      }
    : t;
}
export function face(side: 'left' | 'right', x: number, y: number) {
  return x + (side === 'left' ? 1 : -1) * K * Math.abs(y - CY);
}
function pressAgainst(g: Grain, x: number, side: 'left' | 'right') {
  const s = side === 'left' ? 1 : -1,
    sy = Math.sign(g.y - CY),
    r = radius(g),
    den = 1 + K * K;
  const needed = (r * Math.sqrt(den) - s * (g.x - face(side, x, g.y))) / den;
  if (needed <= 0) return g;
  return {
    ...g,
    x: g.x + s * needed,
    y: CY + sy * Math.max(0, Math.abs(g.y - CY) - K * needed),
  };
}
export const minGap = (t: Batch) => 25 + Math.sqrt(quantity(t.grains)) * 2.2;
export function squeeze(
  t: Batch,
  side: 'left' | 'right',
  target: number,
): Batch {
  if (t.phase !== 'pat') return t;
  const start = t[side],
    end =
      side === 'left'
        ? clamp(target, OPEN_L, t.right - minGap(t))
        : clamp(target, t.left + minGap(t), OPEN_R);
  const n = Math.ceil(Math.abs(end - start) / 1.5);
  if (!n) return t;
  const touched: [boolean, boolean] = [...t.touched];
  let grains = t.grains;
  for (let i = 1; i <= n; i++) {
    const x = start + ((end - start) * i) / n,
      l = side === 'left' ? x : t.left,
      r = side === 'right' ? x : t.right;
    grains = grains.map((g) => {
      const pushed = pressAgainst(g, x, side);
      if (pushed !== g) touched[side === 'left' ? 0 : 1] = true;
      return pushed;
    });
    // Thick grains exclude one another; the inclined pat faces direct them towards the middle.
    for (let iter = 0; iter < 8; iter++) {
      grains = grains.map((g) =>
        pressAgainst(pressAgainst(g, l, 'left'), r, 'right'),
      );
      for (let j = 0; j < grains.length; j++)
        for (let k = j + 1; k < grains.length; k++) {
          const a = grains[j],
            b = grains[k];
          if (!a || !b) continue;
          const d = dist(a, b),
            over = radius(a) + radius(b) - d;
          if (over <= 0) continue;
          const dx = d > 0.0001 ? (b.x - a.x) / d : 0,
            dy = d > 0.0001 ? (b.y - a.y) / d : 1,
            ma = a.ids.length,
            mb = b.ids.length,
            m = ma + mb;
          grains[j] = {
            ...a,
            x: a.x - (dx * over * mb) / m,
            y: a.y - (dy * over * mb) / m,
          };
          grains[k] = {
            ...b,
            x: b.x + (dx * over * ma) / m,
            y: b.y + (dy * over * ma) / m,
          };
        }
    }
  }
  return { ...t, [side]: end, grains, touched };
}
export const ready = (t: Batch) =>
  t.phase === 'pat' &&
  t.touched.every(Boolean) &&
  t.right - t.left <= minGap(t) + 5;
const cross = (a: P, b: P, c: P) =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
export function hull(points: P[]): P[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y),
    half = (ps: P[]) => {
      const out: P[] = [];
      for (const p of ps) {
        while (out.length > 1) {
          const a = out.at(-2),
            b = out.at(-1);
          if (!a || !b || cross(a, b, p) > 0) break;
          out.pop();
        }
        out.push(p);
      }
      return out.slice(0, -1);
    };
  return [...half(sorted), ...half(sorted.reverse())];
}
export const pointString = (ps: readonly P[]) =>
  ps.map((p) => p.x.toFixed(3) + ',' + p.y.toFixed(3)).join(' ');
export function shape(t: Batch): Batch {
  if (!ready(t)) return t;
  const total = quantity(t.grains);
  const origin = t.grains.reduce(
    (p, g) => ({
      x: p.x + (g.x * g.ids.length) / total,
      y: p.y + (g.y * g.ids.length) / total,
    }),
    { x: 0, y: 0 },
  );
  const contour = hull(
    t.grains.flatMap((g) =>
      Array.from({ length: 18 }, (_, i) => ({
        x: g.x - origin.x + radius(g) * Math.cos((i * Math.PI) / 9),
        y: g.y - origin.y + radius(g) * Math.sin((i * Math.PI) / 9),
      })),
    ),
  );
  return { ...t, phase: 'stamp', origin, hull: contour };
}
export function inside(t: Batch, p: P) {
  return (
    t.hull.length > 2 &&
    t.hull.every(
      (v, i) => cross(v, t.hull[(i + 1) % t.hull.length] ?? v, p) >= 0,
    )
  );
}
export function stamp(t: Batch, p: P): Batch {
  return t.phase === 'stamp' && inside(t, p) && t.marks.length < 4
    ? { ...t, marks: [...t.marks, { ...p, angle: t.angle }] }
    : t;
}
