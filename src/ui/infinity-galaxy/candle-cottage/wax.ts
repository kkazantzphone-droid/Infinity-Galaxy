export const pigments = ['wave', 'star', 'dot'] as const;
export type Pigment = (typeof pigments)[number];
export type Holder = 'moon' | 'leaf';
export type Point = { x: number; y: number };
export type Coat = { pigment: Pigment; depth: number };
export const centers: Record<Pigment, number> = {
  wave: 225,
  star: 365,
  dot: 505,
};
export const surface = 236,
  height = 80,
  home: Point = { x: 295, y: 190 },
  maxCoats = 10;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const radius = (count: number) => Math.sqrt(100 + 66 * count);
export function bands(coats: readonly Coat[]) {
  const edges = [...new Set([0, height, ...coats.map((c) => c.depth)])].sort(
    (a, b) => a - b,
  );
  return edges.slice(1).map((hi, i) => {
    const lo = edges[i] ?? 0,
      cover = coats.filter((c) => c.depth >= (lo + hi) / 2);
    return {
      lo,
      hi,
      radius: radius(cover.length),
      count: cover.length,
      pigment: cover.at(-1)?.pigment ?? null,
    };
  });
}
export function ready(holder: Holder, coats: readonly Coat[]) {
  const slices = bands(coats);
  // Adjacent bands made with the same pigment form one visible stripe, even at a stepped edge.
  const spans: { pigment: Pigment | null; length: number }[] = [];
  for (const s of slices) {
    const last = spans.at(-1);
    if (last && last.pigment === s.pigment) last.length += s.hi - s.lo;
    else spans.push({ pigment: s.pigment, length: s.hi - s.lo });
  }
  const ink = new Set(
    spans.filter((s) => s.pigment && s.length >= 7).map((s) => s.pigment),
  );
  const shoulder = slices.find((s) => s.lo <= 48 && s.hi > 48)?.radius ?? 10;
  return (
    ink.size >= 2 &&
    (holder === 'moon' ||
      (coats.length >= 3 && radius(coats.length) - shoulder >= 3))
  );
}
export type State = {
  phase: 'work' | 'wet' | 'ready' | 'windows';
  holder: Holder;
  tip: Point;
  dip: Coat | null;
  wet: Coat | null;
  cool: number;
  fan: number;
  coats: Record<Holder, Coat[]>;
  order: Holder[];
  result:
    | 'start'
    | 'dip'
    | 'dry'
    | 'wet'
    | 'solid'
    | 'thicker'
    | 'peel'
    | 'need'
    | 'needFoot'
    | 'next'
    | 'ready'
    | 'windows'
    | 'full';
};
export const opening: State = {
  phase: 'work',
  holder: 'moon',
  tip: home,
  dip: null,
  wet: null,
  cool: 0,
  fan: 0,
  coats: { moon: [], leaf: [] },
  order: [],
  result: 'start',
};
function wet(s: State, tip: Point): State {
  const coat = s.dip;
  if (!coat || coat.depth < 3) return { ...s, tip, dip: null, result: 'dry' };
  return {
    ...s,
    phase: 'wet',
    wet: coat,
    dip: null,
    tip,
    cool: 0,
    fan: 0,
    result: 'wet',
  };
}
export function carry(s: State, target: Point): State {
  if (s.phase !== 'work' && s.phase !== 'wet') return s;
  const tip = {
    x: clamp(target.x, 188, 542),
    y: clamp(target.y, 150, surface + height),
  };
  if (s.phase === 'wet')
    return { ...s, tip: { x: tip.x, y: Math.min(tip.y, surface - 1) } };
  if (s.coats[s.holder].length >= maxCoats) return { ...s, result: 'full' };
  const room = (depth: number) =>
    Math.min(27, 48 - 0.1 * depth - radius(s.coats[s.holder].length + 1));
  const outside = 49 + radius(s.coats[s.holder].length);
  const old = s.tip;
  if (s.dip) {
    if (tip.y < surface) return wet(s, tip);
    const cx = centers[s.dip.pigment],
      depth = tip.y - surface;
    return {
      ...s,
      tip: { x: clamp(tip.x, cx - room(depth), cx + room(depth)), y: tip.y },
      dip: { ...s.dip, depth: Math.max(s.dip.depth, depth) },
      result: 'dip',
    };
  }
  if (tip.y < surface) return { ...s, tip };
  let x = old.x;
  if (old.y < surface) {
    const f = (surface - old.y) / (tip.y - old.y),
      cross = old.x + (tip.x - old.x) * f;
    const pot = pigments.find((id) => Math.abs(cross - centers[id]) <= room(0));
    const free = room(tip.y - surface);
    if (pot)
      return {
        ...s,
        tip: {
          x: clamp(tip.x, centers[pot] - free, centers[pot] + free),
          y: tip.y,
        },
        dip: { pigment: pot, depth: tip.y - surface },
        result: 'dip',
      };
    if (pigments.some((id) => Math.abs(cross - centers[id]) <= outside))
      return { ...s, tip: { x: cross, y: surface - 1 }, result: 'dry' };
    x = cross;
  }
  // Below the lip, solid pot walls bar sideways entry. A new dip must enter from above.
  for (const id of pigments) {
    const c = centers[id];
    if (x <= c - outside && tip.x > c - outside) tip.x = c - outside;
    else if (x >= c + outside && tip.x < c + outside) tip.x = c + outside;
  }
  return { ...s, tip, result: 'dry' };
}
export function lift(s: State): State {
  if (s.phase === 'wet')
    return { ...s, tip: { x: s.tip.x, y: Math.min(s.tip.y, home.y) } };
  if (s.phase !== 'work') return s;
  const tip = { x: s.tip.x, y: home.y };
  if (s.dip) return wet(s, tip);
  return { ...s, tip, result: 'dry' };
}
export type Action =
  | { type: 'tip'; point: Point }
  | { type: 'pot'; pigment: Pigment }
  | { type: 'holder'; holder: Holder }
  | { type: 'fan'; shift: number }
  | { type: 'restore'; state: State }
  | { type: 'lift' | 'peel' | 'keep' | 'show' | 'replay' };
export function workshop(s: State, a: Action): State {
  if (a.type === 'replay') return opening;
  if (a.type === 'show')
    return s.phase === 'ready'
      ? { ...s, phase: 'windows', result: 'windows' }
      : s;
  if (s.phase !== 'work' && s.phase !== 'wet') return s;
  if (a.type === 'restore') return a.state;
  if (a.type === 'tip') return carry(s, a.point);
  if (a.type === 'lift') return lift(s);
  const coats = s.coats[s.holder];
  if (a.type === 'peel') {
    if (!s.wet && !s.dip && !coats.length) return s;
    return {
      ...s,
      phase: 'work',
      dip: null,
      wet: null,
      cool: 0,
      fan: 0,
      tip: { x: s.tip.x, y: home.y },
      coats:
        s.wet || s.dip
          ? s.coats
          : { ...s.coats, [s.holder]: coats.slice(0, -1) },
      result: 'peel',
    };
  }
  if (a.type === 'fan') {
    if (s.phase !== 'wet' || !s.wet) return s;
    const fan = clamp(a.shift, -42, 42),
      cool = Math.min(1, s.cool + Math.abs(fan - s.fan) / 40);
    if (cool < 1) return { ...s, fan, cool };
    const next = [...coats, s.wet],
      previous = coats.at(-1);
    return {
      ...s,
      phase: 'work',
      wet: null,
      fan: 0,
      cool: 0,
      coats: { ...s.coats, [s.holder]: next },
      result:
        previous &&
        previous.pigment === s.wet.pigment &&
        Math.abs(previous.depth - s.wet.depth) < 3
          ? 'thicker'
          : 'solid',
    };
  }
  if (s.phase === 'wet' || s.dip) return s;
  if (a.type === 'pot')
    return { ...s, tip: { x: centers[a.pigment], y: home.y }, result: 'start' };
  if (a.type === 'holder')
    return s.order.includes(a.holder)
      ? s
      : { ...s, holder: a.holder, tip: home, result: 'start' };
  if (!ready(s.holder, coats))
    return {
      ...s,
      result: s.holder === 'leaf' && ready('moon', coats) ? 'needFoot' : 'need',
    };
  const order = [...s.order, s.holder],
    last = order.length === 2;
  return {
    ...s,
    order,
    phase: last ? 'ready' : 'work',
    holder: last ? s.holder : s.holder === 'moon' ? 'leaf' : 'moon',
    tip: home,
    result: last ? 'ready' : 'next',
  };
}
