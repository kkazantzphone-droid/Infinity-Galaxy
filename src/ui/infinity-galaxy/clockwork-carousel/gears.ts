export const riders = ['seahorse', 'dolphin'] as const;
export const pairs = ['slow', 'reef', 'shell'] as const;
export const friends = ['rabbit', 'duck'] as const;
export type Rider = (typeof riders)[number];
export type Pair = (typeof pairs)[number];
export type Friend = (typeof friends)[number];
export type Point = { x: number; y: number };
export const driver = { x: 267, y: 207 },
  driven = { x: 375, y: 207 };
export const orbit = 110,
  knobRadius = 34;
export const wheels: Record<Pair, readonly [number, number]> = {
  slow: [6, 30],
  reef: [12, 24],
  shell: [18, 18],
};
export const docks: Record<Friend, Point> = {
  rabbit: { x: 485, y: 207 },
  duck: { x: 375, y: 97 },
};
export const radius = (teeth: number) => 3 * teeth;
export function around(center: Point, r: number, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  return {
    x: center.x + r * Math.cos(radians),
    y: center.y + r * Math.sin(radians),
  };
}
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export const output = (pair: Pair, input: number) =>
  (-input * wheels[pair][0]) / wheels[pair][1];
export const seatAt = (pair: Pair, input: number) =>
  around(driven, orbit, 90 + output(pair, input));
export const handleAt = (input: number) =>
  around(driver, knobRadius, 90 + input);
export const angleOf = (p: Point) =>
  (Math.atan2(p.y - driver.y, p.x - driver.x) * 180) / Math.PI;
export function angleStep(from: number, to: number) {
  return ((to - from + 540) % 360) - 180;
}
export type Rig = { pair: Pair; input: number; guest: Friend | null };
const empty = (): Rig => ({ pair: 'reef', input: 0, guest: null });
export type Result =
  | 'start'
  | 'turning'
  | 'water'
  | 'empty'
  | 'hello'
  | 'seated'
  | 'ready'
  | 'fair';
export type Ride = {
  phase: 'build' | 'ready' | 'fair';
  rider: Rider;
  rigs: Record<Rider, Rig>;
  order: Rider[];
  result: Result;
};
export const opening: Ride = {
  phase: 'build',
  rider: 'seahorse',
  rigs: { seahorse: empty(), dolphin: empty() },
  order: [],
  result: 'start',
};
export function landing(r: Rig): Friend | null {
  if (r.input < 177) return null;
  const seat = seatAt(r.pair, r.input);
  return friends.find((friend) => distance(seat, docks[friend]) <= 8) ?? null;
}
function arrived(s: Ride, r: Rig): Result {
  if (r.guest) return 'seated';
  if (r.input < 0.01) return 'start';
  if (r.input < 177) return 'turning';
  const friend = landing(r);
  if (!friend) return 'water';
  return riders.some((id) => s.rigs[id].guest === friend) ? 'empty' : 'hello';
}
export type Action =
  | { type: 'rider'; id: Rider }
  | { type: 'pair'; id: Pair }
  | { type: 'turn'; id: Rider; input: number }
  | { type: 'board' | 'open' | 'replay' };
export function crank(s: Ride, a: Action): Ride {
  if (a.type === 'replay') return opening;
  if (a.type === 'open') {
    if (s.phase !== 'ready') return s;
    return {
      ...s,
      phase: 'fair',
      result: 'fair',
      rigs: {
        seahorse: { ...s.rigs.seahorse, input: 0 },
        dolphin: { ...s.rigs.dolphin, input: 0 },
      },
    };
  }
  if (a.type === 'rider')
    return {
      ...s,
      rider: a.id,
      result:
        s.phase === 'fair'
          ? 'fair'
          : s.phase === 'ready'
            ? 'ready'
            : arrived(s, s.rigs[a.id]),
    };
  const id = a.type === 'turn' ? a.id : s.rider,
    r = s.rigs[id];
  if (a.type === 'turn') {
    if (!Number.isFinite(a.input) || (s.phase !== 'fair' && r.guest)) return s;
    const raw =
      s.phase === 'fair' ? a.input : Math.max(0, Math.min(180, a.input));
    const next = { ...r, input: Math.abs(raw) < 0.01 ? 0 : raw };
    return {
      ...s,
      rider: id,
      rigs: { ...s.rigs, [id]: next },
      result: s.phase === 'fair' ? 'fair' : arrived(s, next),
    };
  }
  if (s.phase !== 'build' || r.guest) return s;
  if (a.type === 'pair') {
    return r.input === 0
      ? {
          ...s,
          result: 'start',
          rigs: { ...s.rigs, [id]: { ...r, pair: a.id } },
        }
      : s;
  }
  const guest = landing(r);
  if (!guest || arrived(s, r) !== 'hello') return s;
  const other = id === 'seahorse' ? 'dolphin' : 'seahorse',
    ready = !!s.rigs[other].guest;
  return {
    ...s,
    rigs: { ...s.rigs, [id]: { ...r, guest } },
    order: [...s.order, id],
    rider: ready ? id : other,
    phase: ready ? 'ready' : 'build',
    result: ready ? 'ready' : 'seated',
  };
}
