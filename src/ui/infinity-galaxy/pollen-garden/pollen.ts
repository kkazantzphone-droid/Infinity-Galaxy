export type Flower = 'amber' | 'rose';
export type Point = { x: number; y: number };
export const flowers = ['amber', 'rose'] as const;
export type Station =
  'amber-dust' | 'rose-dust' | 'amber-centre' | 'rose-centre';
export const beds: Record<Flower, { dust: Point; centre: Point }> = {
  amber: { dust: { x: 153, y: 139 }, centre: { x: 215, y: 218 } },
  rose: { dust: { x: 471, y: 216 }, centre: { x: 402, y: 123 } },
};
export const stations = [
  'amber-dust',
  'rose-centre',
  'rose-dust',
  'amber-centre',
] as const;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const other = (flower: Flower): Flower =>
  flower === 'amber' ? 'rose' : 'amber';
export type Grain = { id: string; flower: Flower; source: Point };
export type OnFur = Grain & { offset: Point };
export type Seed = OnFur & { target: Flower; touch: Point };
const offsets = [
  [-21, -4],
  [-14, -9],
  [-8, 4],
  [-2, -1],
  [5, 7],
  [12, -5],
  [18, 4],
  [22, -3],
] as const;
const grains = flowers.flatMap((flower) =>
  offsets.map(([x, y], i): Grain => ({
    id: flower + i,
    flower,
    source: { x: beds[flower].dust.x + x, y: beds[flower].dust.y + y },
  })),
);
export const fieldGrains = () => grains;
export type Bee = { p: Point; facing: 1 | -1 };
export const inAir = (grain: OnFur, bee: Bee): Point => ({
  x: bee.p.x + grain.offset.x * bee.facing,
  y: bee.p.y + grain.offset.y,
});
export type Garden = {
  phase: 'meadow' | 'nursery';
  bee: Bee;
  fur: OnFur[];
  seeds: Seed[];
  note:
    | 'start'
    | 'brushed'
    | 'empty'
    | 'own'
    | 'grew'
    | 'ready'
    | 'keep'
    | 'nursery';
  opened: Record<Flower, boolean>;
};
export const start = (): Garden => ({
  phase: 'meadow',
  bee: { p: { x: 305, y: 99 }, facing: -1 },
  fur: [],
  seeds: [],
  note: 'start',
  opened: { amber: false, rose: false },
});
export const count = (s: Garden, flower: Flower) =>
  s.seeds.filter((g) => g.target === flower).length;
export const bothReady = (s: Garden) => flowers.every((f) => count(s, f) >= 3);
export function stationInfo(station: Station) {
  const flower: Flower = station.startsWith('amber') ? 'amber' : 'rose',
    kind = station.endsWith('dust') ? 'dust' : 'centre';
  return { flower, kind, point: beds[flower][kind] };
}
export function nearest(p: Point): Station {
  let best: Station = 'amber-dust',
    gap = Infinity;
  for (const name of stations) {
    const d = dist(stationInfo(name).point, p);
    if (d < gap) {
      best = name;
      gap = d;
    }
  }
  return best;
}
function contact(s: Garden, bee: Bee): Garden {
  const used = new Set([...s.fur, ...s.seeds].map((g) => g.id));
  const picked: OnFur[] = [];
  for (const g of grains) {
    if (used.has(g.id)) continue;
    const dx = g.source.x - bee.p.x,
      dy = g.source.y - bee.p.y;
    if ((dx / 29) ** 2 + (dy / 17) ** 2 <= 1)
      picked.push({ ...g, offset: { x: dx * bee.facing, y: dy } });
  }
  const fur: OnFur[] = [],
    seeds: Seed[] = [];
  for (const g of [...s.fur, ...picked]) {
    const target = other(g.flower),
      tip = beds[target].centre,
      p = inAir(g, bee);
    if (dist(tip, p) <= 17)
      seeds.push({ ...g, target, touch: { x: p.x - tip.x, y: p.y - tip.y } });
    else fur.push(g);
  }
  const updated = {
    ...s,
    bee,
    fur,
    seeds: seeds.length ? [...s.seeds, ...seeds] : s.seeds,
  };
  if (seeds.length) updated.note = bothReady(updated) ? 'ready' : 'grew';
  else if (picked.length) updated.note = 'brushed';
  return updated;
}
// Sweep the entire motion, including a fast mouse crossing a tiny anther.
export function travel(s: Garden, wanted: Point) {
  if (s.phase !== 'meadow') return s;
  const to = { x: clamp(wanted.x, 42, 578), y: clamp(wanted.y, 52, 286) },
    from = s.bee.p;
  const dx = to.x - from.x,
    dy = to.y - from.y,
    steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 3));
  const facing: 1 | -1 = Math.abs(dx) < 1 ? s.bee.facing : dx > 0 ? 1 : -1;
  let state = s;
  for (let i = 1; i <= steps; i++)
    state = contact(state, {
      p: { x: from.x + (dx * i) / steps, y: from.y + (dy * i) / steps },
      facing,
    });
  return state;
}
export function visit(s: Garden, station: Station) {
  if (s.phase !== 'meadow') return s;
  const { flower, kind, point } = stationInfo(station);
  // Two short, genuine strokes take different parts of the fuzzy belly
  // across the flower. A child may always fly the same contacts by hand.
  const approach = { x: point.x - 51, y: point.y - 4 };
  let next = travel(s, approach);
  next = travel(next, { x: point.x + 36, y: point.y + 2 });
  next = travel(next, { x: point.x - 30, y: point.y - 4 });
  if (next.seeds.length > s.seeds.length || next.fur.length > s.fur.length)
    return next;
  if (bothReady(next)) return { ...next, note: 'ready' as const };
  if (kind === 'centre')
    return {
      ...next,
      note: next.fur.some((g) => g.flower === flower)
        ? ('own' as const)
        : ('empty' as const),
    };
  return next;
}
export function seedPose(seed: Seed) {
  // A seed grows where a delivered grain met the sticky tip; the two pods
  // display their own contacts with room to distinguish nearby seeds.
  const donor = beds[seed.flower].dust;
  return {
    x: seed.touch.x * 2.7 + (seed.source.x - donor.x) * 1.25,
    y: seed.touch.y * 0.85 + (seed.source.y - donor.y) * 1.1,
  };
}
type Action =
  | { type: 'fly'; to: Point }
  | { type: 'visit'; station: Station }
  | { type: 'restore'; state: Garden }
  | { type: 'pod'; flower: Flower }
  | { type: 'show' | 'replay' };
export function garden(s: Garden, a: Action): Garden {
  switch (a.type) {
    case 'replay':
      return start();
    case 'restore':
      return a.state;
    case 'fly':
      return travel(s, a.to);
    case 'visit':
      return visit(s, a.station);
    case 'show':
      return bothReady(s)
        ? {
            ...s,
            phase: 'nursery',
            note: 'nursery',
            opened: { amber: true, rose: true },
          }
        : { ...s, note: 'keep' };
    case 'pod':
      return s.phase === 'nursery'
        ? { ...s, opened: { ...s.opened, [a.flower]: !s.opened[a.flower] } }
        : s;
  }
}
