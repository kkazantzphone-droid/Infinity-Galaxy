export const parts = ['left', 'key', 'right'] as const;
export type Part = (typeof parts)[number];
export type Visitor = 'ducks' | 'heron';
export type Cap = 'sun' | 'fern';
export type Point = { x: number; y: number };
export type Build = { cap: Cap; at: Record<Part, Point | null> };
export const base = 279,
  cx = 355,
  thickness = 25;
export const pieceNumber: Record<Part, number> = { left: 1, key: 2, right: 3 };
export const racks: Record<Part, Point> = {
  left: { x: 188, y: 112 },
  key: { x: 355, y: 91 },
  right: { x: 520, y: 112 },
};
export const fresh = (): Build => ({
  cap: 'sun',
  at: { left: null, key: null, right: null },
});
export function dimensions(v: Visitor) {
  const r = v === 'ducks' ? (114 ** 2 + 55 ** 2) / (2 * 55) : 68;
  return {
    r,
    cy: v === 'ducks' ? base + r - 55 : base - 32,
    sweep: v === 'ducks' ? Math.asin(114 / r) : Math.PI / 2,
  };
}
const radial = (v: Visitor, angle: number, r: number): Point => ({
  x: cx + r * Math.sin(angle),
  y: dimensions(v).cy - r * Math.cos(angle),
});
const angleAt = (v: Visitor, i: number) =>
  dimensions(v).sweep * ((2 * i) / 5 - 1);
export function face(v: Visitor, i: number) {
  const { r } = dimensions(v),
    a = angleAt(v, i);
  return [radial(v, a, r), radial(v, a, r + thickness)] as const;
}
export function seat(v: Visitor, i: number) {
  return radial(v, angleAt(v, i + 0.5), dimensions(v).r + thickness / 2);
}
export function shape(v: Visitor, i: number, cap: Cap) {
  const { r } = dimensions(v),
    points: Point[] = [];
  for (let n = 0; n <= 8; n++) {
    const q = n / 8,
      crest = i === 2 ? (cap === 'sun' ? 9 : 3) * Math.sin(Math.PI * q) : 0;
    points.push(radial(v, angleAt(v, i + q), r + thickness + crest));
  }
  for (let n = 8; n >= 0; n--) points.push(radial(v, angleAt(v, i + n / 8), r));
  return points;
}
const partAt = (n: number): Part | null =>
  n === 1 ? 'left' : n === 2 ? 'key' : n === 3 ? 'right' : null;
export function openHeight(v: Visitor, dx: number) {
  const { r, cy, sweep } = dimensions(v);
  return Math.abs(dx) <= r * Math.sin(sweep)
    ? base - cy + Math.sqrt(r * r - dx * dx)
    : 0;
}
export function fitsVisitor(v: Visitor, guest: Visitor) {
  // The ducklings paddle abreast of their mother. The heron's tall head needs a different opening.
  const bounds =
    guest === 'ducks'
      ? [
          [0, 28, 38],
          [-80, 13, 18],
          [80, 13, 18],
        ]
      : [[0, 26, 78]];
  return bounds.every(
    ([x = 0, half = 0, h = 0]) => openHeight(v, Math.abs(x) + half) >= h,
  );
}
function positionedFace(v: Visitor, b: Build, i: number, edge: number) {
  const p = partAt(i),
    s = seat(v, i),
    center = p ? b.at[p] : s;
  if (!center) return null;
  return face(v, edge).map((q) => ({
    x: q.x + center.x - s.x,
    y: q.y + center.y - s.y,
  }));
}
/** Test the actual bearing edges and find a compressive line inside all joints under the blocks' weights. */
export function compression(v: Visitor, b: Build): Point[] | null {
  for (let j = 1; j < 5; j++) {
    const l = positionedFace(v, b, j - 1, j),
      r = positionedFace(v, b, j, j);
    if (
      !l ||
      !r ||
      l.some((p, i) => {
        const q = r[i];
        return !q || Math.hypot(p.x - q.x, p.y - q.y) > 1;
      })
    )
      return null;
  }
  const dim = dimensions(v),
    foot = radial(v, -dim.sweep, dim.r + thickness / 2);
  const loads = Array.from({ length: 5 }, (_, i) => ({
    x: seat(v, i).x,
    weight: i === 2 && b.cap === 'sun' ? 1.12 : 1,
  }));
  const reaction = loads.reduce((a, p) => a + p.weight, 0) / 2;
  const moment = (x: number) =>
    reaction * (x - foot.x) -
    loads.reduce((a, p) => a + p.weight * Math.max(0, x - p.x), 0);
  for (const depth of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8]) {
    const push = moment(cx) / (foot.y - (dim.cy - dim.r - depth * thickness));
    if (push <= 0) continue;
    const line = [foot];
    for (let j = 1; j < 5; j++) {
      const a = angleAt(v, j),
        difference = (r: number) => {
          const p = radial(v, a, r);
          return p.y - (foot.y - moment(p.x) / push);
        };
      let lo = dim.r,
        hi = lo + thickness;
      if (difference(lo) * difference(hi) > 0) break;
      for (let k = 0; k < 12; k++) {
        const mid = (lo + hi) / 2;
        if (difference(lo) * difference(mid) <= 0) hi = mid;
        else lo = mid;
      }
      line.push(radial(v, a, (lo + hi) / 2));
    }
    if (line.length === 5)
      return [...line, radial(v, dim.sweep, dim.r + thickness / 2)];
  }
  return null;
}
export type Pose = { x: number; y: number; tilt: number };
export const catchY = base + 13;
export function stonePose(
  v: Visitor,
  b: Build,
  p: Part,
  drop: number,
  standing: boolean,
): Pose {
  const i = pieceNumber[p],
    target = seat(v, i),
    placed = b.at[p];
  if (!placed)
    return { ...racks[p], tilt: p === 'left' ? 16 : p === 'right' ? -16 : 0 };
  if (standing || drop === 0) return { ...placed, tilt: 0 };
  const tilt = (p === 'left' ? 28 : p === 'right' ? -28 : 13) * drop,
    angle = (tilt * Math.PI) / 180;
  const bottom = Math.max(
    ...shape(v, i, b.cap).map(
      (q) =>
        target.y +
        (q.x - target.x) * Math.sin(angle) +
        (q.y - target.y) * Math.cos(angle),
    ),
  );
  return {
    x: placed.x + (p === 'left' ? 8 : p === 'right' ? -8 : 0) * drop,
    y: placed.y + (catchY - bottom) * drop,
    tilt,
  };
}
export function pointList(points: readonly Point[]) {
  return points.map((p) => p.x.toFixed(2) + ',' + p.y.toFixed(2)).join(' ');
}
export type State = {
  phase: 'build' | 'walk';
  active: Visitor;
  builds: Record<Visitor, Build>;
  held: Visitor[];
  chosen: Part;
  drop: number;
  result:
    | 'start'
    | 'fit'
    | 'miss'
    | 'rack'
    | 'raise'
    | 'slip'
    | 'stood'
    | 'liftFirst'
    | 'need'
    | 'try'
    | 'next'
    | 'ready'
    | 'walk';
  visits: Record<Visitor, number>;
};
export const opening = (): State => ({
  phase: 'build',
  active: 'ducks',
  builds: { ducks: fresh(), heron: fresh() },
  held: [],
  chosen: 'left',
  drop: 0,
  result: 'start',
  visits: { ducks: 0, heron: 0 },
});
export type Action =
  | { type: 'choose'; v: Visitor }
  | { type: 'part'; p: Part }
  | { type: 'cap'; cap: Cap }
  | { type: 'place'; p: Part; point: Point }
  | { type: 'drop'; amount: number }
  | { type: 'travel'; step: number }
  | { type: 'keep' | 'visit' | 'reset' };
export function arch(s: State, a: Action): State {
  const v = s.active,
    b = s.builds[v];
  switch (a.type) {
    case 'reset':
      return opening();
    case 'choose':
      return {
        ...s,
        active: a.v,
        chosen: parts.find((p) => !s.builds[a.v].at[p]) ?? 'key',
        drop: s.held.includes(a.v) ? 1 : 0,
        result: s.phase === 'walk' ? 'walk' : 'start',
      };
    case 'part':
      return s.phase === 'build' ? { ...s, chosen: a.p } : s;
    case 'cap':
      if (s.phase !== 'build') return s;
      if (s.drop > 0.001) return { ...s, result: 'liftFirst' };
      return {
        ...s,
        builds: { ...s.builds, [v]: { ...b, cap: a.cap } },
        held: s.held.filter((k) => k !== v),
      };
    case 'place': {
      if (s.phase !== 'build') return s;
      if (s.drop > 0.001) return { ...s, result: 'liftFirst' };
      const target = seat(v, pieceNumber[a.p]),
        fit = Math.hypot(a.point.x - target.x, a.point.y - target.y) <= 26;
      const rack =
        Math.hypot(a.point.x - racks[a.p].x, a.point.y - racks[a.p].y) <= 34;
      if (!fit && !rack) return { ...s, chosen: a.p, result: 'miss' };
      const at = { ...b.at, [a.p]: fit ? target : null };
      return {
        ...s,
        chosen: parts.find((p) => !at[p]) ?? a.p,
        builds: { ...s.builds, [v]: { ...b, at } },
        held: s.held.filter((k) => k !== v),
        result: fit ? 'fit' : 'rack',
      };
    }
    case 'drop': {
      if (s.phase !== 'build' || !Number.isFinite(a.amount)) return s;
      const drop = Math.max(0, Math.min(1, a.amount));
      return {
        ...s,
        drop,
        result: drop === 0 ? 'raise' : compression(v, b) ? 'stood' : 'slip',
      };
    }
    case 'keep': {
      if (s.phase !== 'build') return s;
      if (!compression(v, b) || !fitsVisitor(v, v))
        return { ...s, result: 'need' };
      if (s.drop < 0.995) return { ...s, result: 'try' };
      if (s.held.includes(v)) return s;
      const held = [...s.held, v],
        active = held.length === 1 ? (v === 'ducks' ? 'heron' : 'ducks') : v;
      return {
        ...s,
        held,
        active,
        chosen: parts.find((p) => !s.builds[active].at[p]) ?? 'key',
        drop: held.length === 1 ? 0 : 1,
        result: held.length === 1 ? 'next' : 'ready',
      };
    }
    case 'visit':
      return s.held.length === 2
        ? {
            ...s,
            phase: 'walk',
            active: s.held[0] ?? 'ducks',
            result: 'walk',
            drop: 1,
          }
        : s;
    case 'travel':
      return s.phase === 'walk' && Number.isFinite(a.step)
        ? {
            ...s,
            visits: { ...s.visits, [v]: Math.max(0, Math.min(1, a.step)) },
          }
        : s;
  }
}
