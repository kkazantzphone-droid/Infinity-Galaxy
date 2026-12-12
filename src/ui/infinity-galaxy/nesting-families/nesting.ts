export type Family = 'owl' | 'fox';
export type Charm = 'star' | 'heart' | 'leaf';
export type Size = 0 | 1 | 2;
export type Level = 1 | 2;
export type Point = { x: number; y: number };
export type Layer = {
  level: Level;
  offset: number;
  depth: number;
  angle: number;
};
export type Phase = 'lift' | 'fit' | 'align' | 'closed';
export type FamilyToy = {
  family: Family;
  charm: Charm;
  level: Level;
  phase: Phase;
  cap: Point;
  toy: Point;
  yaw: number;
  layers: Layer[];
};
export const X = 374,
  Y = 240,
  PARK = { x: 508, y: 150 },
  START = { x: 180, y: 326 };
export const sizes = [
  { r: 31, top: 47, base: 28 },
  { r: 51, top: 78, base: 48 },
  { r: 78, top: 119, base: 75 },
] as const;
export const walls = [4, 6, 8] as const;
export const families: Family[] = ['owl', 'fox'],
  charms: Charm[] = ['star', 'leaf', 'heart'];
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(b, n));
export const small = (level: Level): Size => (level === 1 ? 0 : 1);
export const angle = (a: number) => ((a % 360) + 360) % 360;
export const seamError = (a: number) => Math.abs(((angle(a) + 90) % 180) - 90);
const levels = (s: Size) => {
  const a = sizes[s];
  return [
    -a.top,
    -a.top * 0.8,
    -a.top * 0.35,
    0,
    a.base * 0.25,
    a.base * 0.72,
    a.base,
  ];
};
const widths = [0.12, 0.66, 0.91, 1, 0.985, 0.86, 0.61];
export function radius(s: Size, y: number) {
  const rows = levels(s);
  if (y < -sizes[s].top || y > sizes[s].base) return 0;
  for (let i = 1; i < rows.length; i++) {
    const lo = rows[i - 1] ?? 0,
      hi = rows[i] ?? 0;
    if (y <= hi) {
      const f = (y - lo) / (hi - lo);
      return (
        sizes[s].r * ((widths[i - 1] ?? 0) * (1 - f) + (widths[i] ?? 0) * f)
      );
    }
  }
  return 0;
}
export const floorDepth = (level: Level) => sizes[level].base - walls[level];
export const opening = (level: Level) => sizes[level].r - walls[level];
export function outline(s: Size, cap: boolean) {
  const rows = levels(s).filter((y) => (cap ? y <= 0 : y >= 0));
  const left = rows.map((y) => [-radius(s, y), y]),
    right = rows
      .slice()
      .reverse()
      .map((y) => [radius(s, y), y]);
  return [...left, ...right].map(([x, y]) => x + ',' + y).join(' ');
}
export function contactPoint(level: Level, p: Point): Point {
  const c = small(level),
    sign = p.x < X ? -1 : 1,
    childSeam = p.y - sizes[c].base;
  const first = Math.max(Y, childSeam - sizes[c].top),
    last = Math.max(first, Math.min(p.y, Y + floorDepth(level)));
  let best = { x: X + sign * opening(level), y: first },
    delta = Infinity;
  for (let i = 0; i <= 64; i++) {
    const y = first + ((last - first) * i) / 64,
      wall = radius(level, y - Y) - walls[level],
      edge = Math.abs(p.x - X) + radius(c, y - childSeam);
    const gap = Math.abs(wall - edge);
    if (gap < delta) {
      best = { x: X + sign * wall, y };
      delta = gap;
    }
  }
  return best;
}
export function fresh(family: Family): FamilyToy {
  return {
    family,
    charm: family === 'owl' ? 'star' : 'leaf',
    level: 1,
    phase: 'lift',
    cap: { x: X, y: Y },
    toy: { ...START },
    yaw: family === 'owl' ? 60 : -60,
    layers: [],
  };
}
export function outer(t: FamilyToy): FamilyToy {
  if (t.level !== 1 || t.phase !== 'closed') return t;
  return {
    ...t,
    level: 2,
    phase: 'lift',
    cap: { x: X, y: Y },
    toy: { ...START },
    yaw: t.family === 'owl' ? -60 : 60,
  };
}
export function liftCap(t: FamilyToy, p: Point): FamilyToy {
  if (t.phase === 'closed') return t;
  const s = sizes[t.level],
    y = clamp(p.y, s.top + 5, Y + 16);
  const cap = { x: clamp(p.x, 120 + s.r, 595 - s.r), y };
  if (t.phase === 'lift' && y > Y - 9) cap.x = X;
  const clear = Y - y >= 30 || Math.abs(cap.x - X) >= s.r + 10;
  return { ...t, cap, phase: t.phase === 'lift' && clear ? 'fit' : t.phase };
}
const intersects = (lo: number, hi: number, a: number, b: number) =>
  hi > a + 1e-7 && lo < b - 1e-7;
export function collides(level: Level, p: Point) {
  const child = small(level),
    size = sizes[child],
    seam = p.y - size.base,
    bottom = Y + sizes[level].base;
  if (p.y <= Y || Math.abs(p.x - X) > sizes[level].r + size.r) return false;
  const first = Math.max(Y, seam - size.top),
    last = Math.min(p.y, bottom);
  if (first > last) return false;
  const samples = [
    first,
    last,
    Y + floorDepth(level),
    ...levels(child).map((a) => a + seam),
    ...levels(level).map((a) => a + Y),
  ]
    .filter((n) => n >= first && n <= last)
    .sort((a, b) => a - b);
  function touches(y: number) {
    const c = radius(child, y - seam),
      r = radius(level, y - Y),
      inner = y > Y + floorDepth(level) + 1e-7 ? 0 : r - walls[level];
    return (
      intersects(p.x - c, p.x + c, X - r, X - inner) ||
      intersects(p.x - c, p.x + c, X + inner, X + r)
    );
  }
  return samples.some(
    (h, i) => touches(h) || (i > 0 && touches((h + (samples[i - 1] ?? h)) / 2)),
  );
}
/** Tests the cutaway lid's wall and roof against the entire closed child. */
export function hitsCap(level: Level, cap: Point, foot: Point) {
  const c = small(level),
    childSeam = foot.y - sizes[c].base,
    tip = cap.y - sizes[level].top;
  const lo = Math.max(tip, childSeam - sizes[c].top),
    hi = Math.min(cap.y, foot.y);
  if (lo >= hi || Math.abs(foot.x - cap.x) >= sizes[level].r + sizes[c].r)
    return false;
  const roof = tip + walls[level],
    heights = [
      lo,
      hi,
      roof,
      ...levels(c).map((n) => childSeam + n),
      ...levels(level).map((n) => cap.y + n),
    ]
      .filter((n) => n >= lo && n <= hi)
      .sort((a, b) => a - b);
  function conflict(y: number) {
    const r = radius(level, y - cap.y),
      bore = y < roof ? 0 : Math.max(0, r - walls[level]),
      h = radius(c, y - childSeam);
    return (
      intersects(foot.x - h, foot.x + h, cap.x - r, cap.x - bore) ||
      intersects(foot.x - h, foot.x + h, cap.x + bore, cap.x + r)
    );
  }
  return heights.some(
    (h, i) =>
      conflict(h) || (i > 0 && conflict((h + (heights[i - 1] ?? h)) / 2)),
  );
}
export function slide(level: Level, start: Point, target: Point, cap?: Point) {
  const s = sizes[small(level)],
    end = {
      x: clamp(target.x, 115 + s.r, 593 - s.r),
      y: clamp(target.y, s.top + s.base + 7, 347),
    };
  const dx = end.x - start.x,
    dy = end.y - start.y,
    n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 2));
  const at = (f: number) => ({ x: start.x + f * dx, y: start.y + f * dy });
  const blocked = (f: number) => {
    const p = at(f);
    return collides(level, p) || (cap !== undefined && hitsCap(level, cap, p));
  };
  for (let i = 1; i <= n; i++) {
    if (blocked(i / n)) {
      let lo = (i - 1) / n,
        hi = i / n;
      for (let j = 0; j < 20; j++) {
        const mid = (lo + hi) / 2;
        if (blocked(mid)) hi = mid;
        else lo = mid;
      }
      return { point: at(lo), blocked: true };
    }
  }
  return { point: end, blocked: false };
}
export function moveToy(t: FamilyToy, p: Point) {
  if (t.phase !== 'fit') return { toy: t, blocked: false };
  const result = slide(t.level, t.toy, p, t.cap);
  return { toy: { ...t, toy: result.point }, blocked: result.blocked };
}
export function centre(t: FamilyToy) {
  const up = moveToy(t, { x: t.toy.x, y: Y - 12 }).toy;
  return moveToy(up, { x: X, y: Y - 12 }).toy;
}
export function seat(t: FamilyToy): FamilyToy {
  if (t.phase !== 'fit' || Math.abs(t.toy.x - X) > opening(t.level)) return t;
  const limitY = Y + floorDepth(t.level);
  return t.toy.y >= limitY - 1.6 &&
    !collides(t.level, { x: t.toy.x, y: limitY })
    ? { ...t, phase: 'align', toy: { x: t.toy.x, y: limitY } }
    : t;
}
export function twist(t: FamilyToy, delta: number): FamilyToy {
  return t.phase === 'align' ? { ...t, yaw: angle(t.yaw + delta) } : t;
}
export function close(t: FamilyToy): FamilyToy {
  if (
    t.phase !== 'align' ||
    Math.abs(t.cap.x - X) > 23 ||
    Math.abs(t.cap.y - Y) > 22 ||
    hitsCap(t.level, { x: X, y: Y }, t.toy)
  )
    return t;
  const lined = { ...t, cap: { x: X, y: Y } };
  if (seamError(t.yaw) > 15) return lined;
  const yaw = angle(Math.round(t.yaw / 180) * 180);
  return {
    ...lined,
    yaw,
    phase: 'closed',
    layers: [
      ...t.layers,
      { level: t.level, offset: t.toy.x - X, depth: t.toy.y - Y, angle: yaw },
    ],
  };
}
export function fitLid(t: FamilyToy) {
  return close({ ...t, cap: { x: X, y: Y } });
}
export function twistAndSeat(t: FamilyToy, delta: number) {
  const v = twist(t, delta);
  return Math.abs(v.cap.y - Y) < 1 && Math.abs(v.cap.x - X) < 1 ? close(v) : v;
}

export type Revealed = Partial<Record<1 | 2 | 3 | 4, Point>>;
export const exhibitPositions = (
  t: FamilyToy,
  openness: number,
  placed: Revealed = {},
) => {
  const middle = t.layers.find((l) => l.level === 2),
    baby = t.layers.find((l) => l.level === 1);
  const outerBase = { x: 389, y: 247 };
  const part = (from: Point, to: Point, step: number) => {
    const a = clamp(openness - step, 0, 1),
      p = placed[(step + 1) as 1 | 2 | 3 | 4];
    return p && a > 0
      ? p
      : { x: from.x + (to.x - from.x) * a, y: from.y + (to.y - from.y) * a };
  };
  const outerCap = part(outerBase, { x: 497, y: 137 }, 0),
    seat1 = {
      x: outerBase.x + (middle?.offset ?? 0),
      y: outerBase.y + (middle?.depth ?? 0) - sizes[1].base,
    },
    midBase = part(seat1, { x: 253, y: 239 }, 1),
    midCap = part(midBase, { x: 157, y: 148 }, 2),
    seat0 = {
      x: midBase.x + (baby?.offset ?? 0),
      y: midBase.y + (baby?.depth ?? 0) - sizes[0].base,
    },
    tiny = part(seat0, { x: 283, y: 139 }, 3);
  return { outerBase, outerCap, midBase, midCap, tiny };
};
