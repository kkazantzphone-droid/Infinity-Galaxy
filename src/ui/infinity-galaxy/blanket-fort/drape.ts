export type Room = 0 | 1;
export type Side = 'left' | 'right';
export type Arch = { left: number; right: number; room: Room };
export type Shelter = Arch & {
  door: Side;
  seat: number;
  guest: number;
  sag: number;
};
export type Fort = Arch & {
  phase: 'room' | 'cosy' | 'party';
  door: Side;
  seat: number;
  guest: number;
  chair: Side;
  saved: Shelter[];
  chosen: Room;
  note:
    | 'intro'
    | 'chair'
    | 'tight'
    | 'seat'
    | 'door'
    | 'brush'
    | 'cosy'
    | 'next'
    | 'party';
};
export const floor = 303;
export const cloth = (room: Room) => (room === 0 ? 339 : 347);
export const peg = (room: Room, side: Side) =>
  room === 0 ? (side === 'left' ? 131 : 153) : side === 'left' ? 151 : 127;
const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const outside = (s: Arch, door: Side) =>
  door === 'left' ? s.left - 44 : s.right + 44;
export const bed = (s: Arch, seat: number) =>
  s.left + (s.right - s.left) * seat;
export function start(room: Room = 0): Fort {
  const arch = {
    room,
    left: room === 0 ? 198 : 205,
    right: room === 0 ? 374 : 397,
  };
  const door = room === 0 ? 'left' : 'right';
  return {
    ...arch,
    door,
    guest: outside(arch, door),
    phase: 'room',
    chair: room === 0 ? 'left' : 'right',
    seat: room === 0 ? 0.55 : 0.45,
    saved: [],
    chosen: 0,
    note: room === 0 ? 'intro' : 'next',
  };
}
export function lineY(s: Arch, t: number, sag: number) {
  const a = peg(s.room, 'left'),
    b = peg(s.room, 'right');
  return a + (b - a) * t + 4 * sag * t * (1 - t);
}
export function arcLength(s: Arch, sag: number) {
  const dx = (s.right - s.left) / 40;
  let length = 0,
    previous = lineY(s, 0, sag);
  for (let i = 1; i <= 40; i++) {
    const y = lineY(s, i / 40, sag);
    length += Math.hypot(dx, y - previous);
    previous = y;
  }
  return length;
}
export function sagFor(s: Arch) {
  let lo = 0,
    hi = cloth(s.room) / 2;
  for (let i = 0; i < 30; i++) {
    const middle = (lo + hi) / 2;
    if (arcLength(s, middle) > cloth(s.room)) hi = middle;
    else lo = middle;
  }
  return (lo + hi) / 2;
}
export function slide(s: Fort, which: Side, to: number): Fort {
  if (s.phase === 'party' || !Number.isFinite(to)) return s;
  const dy = peg(s.room, 'right') - peg(s.room, 'left');
  const maxSpan = Math.sqrt(cloth(s.room) ** 2 - dy ** 2) - 0.5;
  const left =
    which === 'left'
      ? clamp(to, Math.max(58, s.right - maxSpan), s.right - 124)
      : s.left;
  const right =
    which === 'right'
      ? clamp(to, s.left + 124, Math.min(542, s.left + maxSpan))
      : s.right;
  const next = { ...s, left, right, phase: 'room' as const, chair: which };
  return {
    ...next,
    guest: outside(next, next.door),
    note: Math.abs(next[which] - to) > 0.2 ? 'tight' : 'chair',
  };
}
export function chooseDoor(s: Fort, door: Side): Fort {
  if (s.phase === 'party') return s;
  return { ...s, phase: 'room', door, guest: outside(s, door), note: 'door' };
}
export function putBed(s: Fort, x: number): Fort {
  if (s.phase === 'party') return s;
  return {
    ...s,
    phase: 'room',
    seat: clamp((x - s.left) / (s.right - s.left), 0.3, 0.7),
    guest: outside(s, s.door),
    note: 'seat',
  };
}
export const height = (room: Room) => (room === 0 ? 79 : 109);
export const width = (room: Room) => (room === 0 ? 64 : 68);
// Crown and ear landmarks of the two painted toys. The taller rabbit has a
// narrow pair of ears behind its face, while the bear's rounded head is wider.
export function touches(s: Arch, x: number, sag: number, door: Side) {
  const shape =
    s.room === 0
      ? [
          [-18, 0.77],
          [-11, 0.98],
          [1, 1],
          [9, 0.87],
          [18, 0.74],
        ]
      : [
          [-14, 0.92],
          [-8, 1],
          [-1, 0.91],
          [8, 0.66],
          [18, 0.59],
        ];
  for (const [offset = 0, ratio = 0] of shape) {
    const at = x + (door === 'left' ? offset : -offset),
      t = (at - s.left) / (s.right - s.left);
    if (t < 0 || t > 1) continue;
    if (lineY(s, t, sag) + 3 > floor - height(s.room) * ratio) return true;
  }
  return false;
}
export function walkToward(s: Fort, to: number): Fort {
  if (s.phase !== 'room') return s;
  const sag = sagFor(s),
    from = outside(s, s.door),
    distance = Math.abs(to - from);
  const steps = Math.max(1, Math.ceil(distance / 1.5));
  let guest = from;
  for (let i = 1; i <= steps; i++) {
    const x = from + ((to - from) * i) / steps;
    if (touches(s, x, sag, s.door)) return { ...s, guest, note: 'brush' };
    guest = x;
  }
  return { ...s, guest: to, note: 'door' };
}
export function invite(s: Fort): Fort {
  if (s.phase !== 'room') return s;
  const next = walkToward(s, bed(s, s.seat));
  return next.note === 'brush'
    ? next
    : { ...next, phase: 'cosy', note: 'cosy' };
}
export function keep(s: Fort): Fort {
  if (s.phase !== 'cosy') return s;
  const item: Shelter = {
    room: s.room,
    left: s.left,
    right: s.right,
    seat: s.seat,
    door: s.door,
    guest: s.guest,
    sag: sagFor(s),
  };
  const saved = [...s.saved, item];
  return s.room === 0
    ? { ...start(1), saved }
    : { ...s, saved, phase: 'party', chosen: 1, note: 'party' };
}
