export type Wagon = 'berries' | 'tea';
export type Siding = Wagon;
export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Pose extends Point {
  readonly angle: number;
}
export const sidings = ['berries', 'tea'] as const;
export const wheelbase = 54;
export const station = 32;
export const railY: Record<Siding, number> = { berries: 134, tea: 293 };
interface Sample extends Point {
  readonly s: number;
}
function makeTrack(siding: Siding): readonly Sample[] {
  const y = railY[siding],
    track: Sample[] = [
      { x: 48, y: 222, s: 0 },
      { x: 258, y: 222, s: 210 },
    ];
  let prev = track[1] as Sample;
  for (let i = 1; i <= 30; i++) {
    const t = i / 30,
      k = 1 - t,
      x =
        k * k * k * 258 +
        3 * k * k * t * 311 +
        3 * k * t * t * 338 +
        t * t * t * 392,
      h = (k * k * k + 3 * k * k * t) * 222 + (3 * k * t * t + t * t * t) * y;
    const next = { x, y: h, s: prev.s + Math.hypot(x - prev.x, h - prev.y) };
    track.push(next);
    prev = next;
  }
  track.push({ x: 571, y, s: prev.s + 179 });
  return track;
}
export const tracks = { berries: makeTrack('berries'), tea: makeTrack('tea') };
export const dock = (side: Siding) =>
  (tracks[side].at(-1)?.s ?? 0) - (571 - 505);
export function position(side: Siding, distance: number): Pose {
  const track = tracks[side];
  let prev = track[0] as Sample;
  for (const next of track.slice(1)) {
    if (distance <= next.s) {
      const part = Math.max(0, (distance - prev.s) / (next.s - prev.s));
      return {
        x: prev.x + (next.x - prev.x) * part,
        y: prev.y + (next.y - prev.y) * part,
        angle: (Math.atan2(next.y - prev.y, next.x - prev.x) * 180) / Math.PI,
      };
    }
    prev = next;
  }
  return { x: prev.x, y: prev.y, angle: 0 };
}
export function closestDistance(side: Siding, p: Point) {
  const track = tracks[side];
  let best = Infinity,
    distance = 0,
    prev = track[0] as Sample;
  for (const next of track.slice(1)) {
    const dx = next.x - prev.x,
      dy = next.y - prev.y,
      t = Math.max(
        0,
        Math.min(
          1,
          ((p.x - prev.x) * dx + (p.y - prev.y) * dy) / (dx * dx + dy * dy),
        ),
      );
    const d = Math.hypot(p.x - prev.x - t * dx, p.y - prev.y - t * dy);
    if (d < best) {
      best = d;
      distance = prev.s + (next.s - prev.s) * t;
    }
    prev = next;
  }
  return distance;
}
export function hitch(p: Pose, end: 'front' | 'rear'): Point {
  const x = end === 'front' ? -27 : 27,
    y = -10,
    a = (p.angle * Math.PI) / 180;
  return {
    x: p.x + x * Math.cos(a) - y * Math.sin(a),
    y: p.y + x * Math.sin(a) + y * Math.cos(a),
  };
}
export type Phase = 'yard' | 'moving' | 'ready' | 'meadow' | 'picnic';
export type Feedback =
  | 'start'
  | 'switched'
  | 'park'
  | 'contact'
  | 'joined'
  | 'released'
  | 'remote'
  | 'needBay'
  | 'empty'
  | 'home';
export interface Yard {
  readonly side: Siding;
  readonly parked: Record<Siding, Wagon | null>;
  readonly order: readonly Wagon[];
  readonly at: 'station' | 'line' | 'siding';
  readonly distance: number;
  readonly phase: Phase;
  readonly moving: { readonly from: number; readonly to: number } | null;
  readonly feedback: Feedback;
  readonly meadowStop: number;
}
export const fresh: Yard = {
  side: 'berries',
  parked: { berries: 'berries', tea: 'tea' },
  order: [],
  at: 'station',
  distance: station,
  phase: 'yard',
  moving: null,
  feedback: 'start',
  meadowStop: 0,
};
export function endOfTravel(s: Yard) {
  // With a wagon waiting, the rear coupling must meet its leading coupling.
  // At an empty berth, the last vehicle itself can be spotted on the parking mark.
  return (
    dock(s.side) - (s.order.length + (s.parked[s.side] ? 1 : 0)) * wheelbase
  );
}
export function tailPose(s: Yard, distance = s.distance): Pose {
  return position(s.side, distance + s.order.length * wheelbase);
}
export function canCouple(s: Yard) {
  const load = s.parked[s.side];
  if (!load || s.moving || s.phase === 'meadow' || s.phase === 'picnic')
    return false;
  const a = hitch(tailPose(s), 'rear'),
    b = hitch(position(s.side, dock(s.side)), 'front');
  return Math.hypot(a.x - b.x, a.y - b.y) < 2;
}
export function canRelease(s: Yard) {
  return (
    s.phase === 'yard' &&
    !s.moving &&
    s.order.length > 0 &&
    s.parked[s.side] === null &&
    Math.abs(s.distance + s.order.length * wheelbase - dock(s.side)) < 2
  );
}
function stopped(s: Yard, distance: number): Yard {
  const end = endOfTravel(s),
    v = Math.min(end, Math.max(station, distance));
  const at =
    v <= station + 0.7 ? 'station' : v >= end - 0.7 ? 'siding' : 'line';
  return {
    ...s,
    distance: at === 'station' ? station : at === 'siding' ? end : v,
    at,
    moving: null,
    phase: at === 'station' && s.order.length === 2 ? 'ready' : 'yard',
    feedback:
      at === 'siding'
        ? s.parked[s.side]
          ? 'contact'
          : 'park'
        : at === 'station'
          ? 'home'
          : 'switched',
  };
}
type Action =
  | { type: 'switch'; side: Siding }
  | { type: 'place'; distance: number }
  | {
      type:
        | 'back'
        | 'forward'
        | 'settle'
        | 'couple'
        | 'release'
        | 'depart'
        | 'next'
        | 'replay';
    };
export function shunt(s: Yard, a: Action): Yard {
  if (a.type === 'next' && s.phase === 'meadow') {
    const meadowStop = s.meadowStop + 1;
    return { ...s, meadowStop, phase: meadowStop === 3 ? 'picnic' : 'meadow' };
  }
  if (a.type === 'replay' && s.phase === 'picnic') return fresh;
  if (a.type === 'settle') return s.moving ? stopped(s, s.moving.to) : s;
  if (s.phase !== 'yard' && s.phase !== 'ready') return s;
  switch (a.type) {
    case 'switch':
      return s.at === 'station'
        ? { ...s, side: a.side, feedback: 'switched' }
        : s;
    case 'place':
      return stopped(s, a.distance);
    case 'back':
    case 'forward': {
      const to = a.type === 'back' ? endOfTravel(s) : station;
      return Math.abs(s.distance - to) < 0.5
        ? s
        : { ...s, phase: 'moving', moving: { from: s.distance, to } };
    }
    case 'couple': {
      const load = s.parked[s.side];
      if (!load || !canCouple(s))
        return { ...s, feedback: load ? 'remote' : 'empty' };
      return {
        ...s,
        order: [...s.order, load],
        parked: { ...s.parked, [s.side]: null },
        feedback: 'joined',
      };
    }
    case 'release': {
      const load = s.order.at(-1);
      if (!load || !canRelease(s)) return { ...s, feedback: 'needBay' };
      return {
        ...s,
        order: s.order.slice(0, -1),
        parked: { ...s.parked, [s.side]: load },
        feedback: 'released',
      };
    }
    case 'depart':
      return s.phase === 'ready' ? { ...s, phase: 'meadow', meadowStop: 0 } : s;
    default:
      return s;
  }
}
