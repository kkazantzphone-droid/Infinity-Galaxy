export type Side = 'left' | 'right';
export type Passenger = 'duck' | 'frog' | 'turtle' | 'cat';
export const passengers = ['duck', 'frog', 'turtle', 'cat'] as const;
export type Stop = 'reeds' | 'willow';
export const stops = ['reeds', 'willow'] as const;
export type Hull = { left: number; right: number };
export const floorWidth = 100,
  flap = 76;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
const rad = (degrees: number) => (degrees * Math.PI) / 180;
export function rim(h: Hull, side: Side) {
  const angle = rad(h[side]),
    sgn = side === 'left' ? -1 : 1;
  return {
    x: sgn * (floorWidth / 2 + flap * Math.cos(angle)),
    y: -flap * Math.sin(angle),
  };
}
export const startHull = (): Hull => ({ left: 9, right: 25 });
export const weights: Record<Passenger, number> = {
  duck: 1250,
  frog: 1550,
  turtle: 2350,
  cat: 1950,
};
export const loadOf = (cargo: Passenger[]) =>
  840 + cargo.reduce((sum, id) => sum + weights[id], 0);
export function areaAt(h: Hull, depth: number) {
  const d = Math.max(0, depth);
  return (
    floorWidth * d +
    0.5 * d * d * (1 / Math.tan(rad(h.left)) + 1 / Math.tan(rad(h.right)))
  );
}
export function floatAt(h: Hull, cargo: Passenger[]) {
  const left = -rim(h, 'left').y,
    right = -rim(h, 'right').y,
    lip = Math.min(left, right),
    capacity = areaAt(h, lip),
    load = loadOf(cargo);
  // Solve the displaced cross-section continuously rather than snapping each passenger to a waterline.
  let lo = 0,
    hi = Math.max(lip, 100);
  for (let i = 0; i < 34; i++) {
    const mid = (lo + hi) / 2;
    if (areaAt(h, mid) < load) lo = mid;
    else hi = mid;
  }
  const draft = (lo + hi) / 2,
    freeboard = lip - draft,
    wet = load > capacity;
  return {
    draft,
    freeboard,
    capacity,
    load,
    lip,
    wet,
    side: left <= right ? ('left' as const) : ('right' as const),
    watervolume: Math.max(0, load - capacity),
  };
}
export function foldAngle(side: Side, x: number, y: number) {
  const base = ((side === 'left' ? -1 : 1) * floorWidth) / 2;
  const along = (x - base) * (side === 'left' ? -1 : 1);
  return clamp((Math.atan2(-y, Math.max(0, along)) * 180) / Math.PI, 7, 85);
}
export type Boat = {
  hull: Hull;
  cargo: Passenger[];
  stop: Stop;
  water: ReturnType<typeof floatAt>;
};
export type Note =
  | 'start'
  | 'shaped'
  | 'aboard'
  | 'shore'
  | 'floating'
  | 'flood'
  | 'rescued'
  | 'guests'
  | 'launchFirst'
  | 'second'
  | 'fair';
export type Pond = {
  phase: 'bench' | 'afloat' | 'flooded' | 'fair';
  stop: Stop;
  hull: Hull;
  cargo: Passenger[];
  made: Boat[];
  selected: number;
  note: Note;
};
export function start(): Pond {
  return {
    phase: 'bench',
    stop: 'reeds',
    hull: startHull(),
    cargo: [],
    made: [],
    selected: 0,
    note: 'start',
  };
}
export function shape(s: Pond, side: Side, angle: number): Pond {
  if (s.phase !== 'bench') return s;
  return {
    ...s,
    hull: { ...s.hull, [side]: clamp(angle, 7, 85) },
    note: 'shaped',
  };
}
export function seat(s: Pond, id: Passenger): Pond {
  if (s.phase === 'flooded' || s.phase === 'fair') return s;
  const was = s.cargo.includes(id),
    cargo = was ? s.cargo.filter((v) => v !== id) : [...s.cargo, id];
  if (s.phase === 'afloat' && floatAt(s.hull, cargo).wet)
    return { ...s, cargo, phase: 'flooded', note: 'flood' };
  return { ...s, cargo, note: was ? 'shore' : 'aboard' };
}
export function launch(s: Pond): Pond {
  if (s.phase !== 'bench') return s;
  const wet = floatAt(s.hull, s.cargo).wet;
  return {
    ...s,
    phase: wet ? 'flooded' : 'afloat',
    note: wet ? 'flood' : 'floating',
  };
}
export function lift(s: Pond): Pond {
  return s.phase === 'afloat' || s.phase === 'flooded'
    ? { ...s, phase: 'bench', note: 'rescued' }
    : s;
}
export function invited(s: Pond) {
  return (
    s.cargo.length >= 2 &&
    s.cargo.some((p) =>
      s.stop === 'reeds'
        ? p === 'duck' || p === 'frog'
        : p === 'turtle' || p === 'cat',
    )
  );
}
export function sail(s: Pond): Pond {
  if (s.phase === 'flooded' || s.phase === 'fair') return s;
  if (s.phase !== 'afloat') return { ...s, note: 'launchFirst' };
  if (!invited(s)) return { ...s, note: 'guests' };
  const made = [
    ...s.made,
    {
      hull: { ...s.hull },
      cargo: [...s.cargo],
      stop: s.stop,
      water: floatAt(s.hull, s.cargo),
    },
  ];
  return made.length === 2
    ? { ...s, made, phase: 'fair', note: 'fair', selected: 0 }
    : { ...start(), made, stop: 'willow', note: 'second' };
}
export function choose(s: Pond, which: number): Pond {
  return s.phase === 'fair' && s.made[which] ? { ...s, selected: which } : s;
}
