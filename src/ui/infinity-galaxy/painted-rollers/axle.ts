export type Garden = 'sun' | 'bell';
export type Side = 'left' | 'right';
export type Ink = 'leaf' | 'dots' | 'flower' | 'crescent';
export type Radius = 14 | 17 | 20;
export type Rim = { radius: Radius; ink: Ink };
export type Rig = Record<Side, Rim>;
export type Point = { x: number; y: number };
export type Pose = Point & {
  h: number;
  phase: number;
  flipped: boolean;
  rig: Rig;
};
export type Stamp = Point & { h: number; ink: Ink; side: Side; tooth: number };
export type Frame = Pose & { marks: Stamp[]; fitted: boolean };
export type Print = { frames: Frame[]; edge: boolean };
export const AXLE = 52;
export const pitch = Math.PI / 3;
export const sides: Side[] = ['left', 'right'];
export const palette: Record<Ink, string> = {
  leaf: '#a54851',
  dots: '#227477',
  flower: '#875381',
  crescent: '#aa671b',
};
export const gates: Record<Garden, Point[]> = {
  sun: [{ x: 440, y: 218 }],
  bell: [
    { x: 315, y: 118 },
    { x: 315, y: 318 },
  ],
};
export const gateReach = 29;
export function frameAt(p: Print, i: number) {
  const f = p.frames[i];
  if (!f) throw new RangeError('That roller frame is outside this print.');
  return f;
}
export const last = (p: Print) => frameAt(p, p.frames.length - 1);
export const gauge = (rig: Rig) =>
  Math.hypot(AXLE, rig.right.radius - rig.left.radius);
export function curvature(rig: Rig) {
  const l = rig.left.radius,
    r = rig.right.radius;
  return (l - r) / ((gauge(rig) * (l + r)) / 2);
}
export function fresh(g: Garden): Print {
  const rig: Rig = {
    left: { radius: g === 'sun' ? 17 : 14, ink: 'leaf' },
    right: { radius: g === 'sun' ? 17 : 20, ink: 'dots' },
  };
  return {
    frames: [
      {
        x: 176,
        y: 218,
        h: 0,
        phase: 0,
        flipped: false,
        rig,
        fitted: true,
        marks: [],
      },
    ],
    edge: false,
  };
}
export const boards = (): Record<Garden, Print> => ({
  sun: fresh('sun'),
  bell: fresh('bell'),
});
export function contact(p: Pose, side: Side): Point {
  const d = gauge(p.rig) * (side === 'left' ? -0.5 : 0.5);
  return { x: p.x - Math.sin(p.h) * d, y: p.y + Math.cos(p.h) * d };
}
export function roll(p: Pose, ds: number): Pose {
  const k = curvature(p.rig),
    dh = ds * k;
  // Integral of the rotating forward tangent, stable in the equal-wheel limit.
  const chord = Math.abs(dh) < 1e-8 ? ds : (ds * Math.sin(dh / 2)) / (dh / 2);
  return {
    ...p,
    x: p.x + chord * Math.cos(p.h + dh / 2),
    y: p.y + chord * Math.sin(p.h + dh / 2),
    h: p.h + dh,
    phase: p.phase + (2 * ds) / (p.rig.left.radius + p.rig.right.radius),
  };
}
export function allowed(p: Pose) {
  return sides.every((side) => {
    const c = contact(p, side),
      r = p.rig[side].radius,
      ex = Math.abs(Math.cos(p.h)) * r + 4,
      ey = Math.abs(Math.sin(p.h)) * r + 4;
    return (
      c.x - ex >= 127 && c.x + ex <= 574 && c.y - ey >= 46 && c.y + ey <= 353
    );
  });
}
function marksBetween(from: Pose, to: Pose): Stamp[] {
  const sign = Math.sign(to.phase - from.phase),
    out: Stamp[] = [];
  if (!sign) return out;
  const first =
    sign === 1
      ? Math.floor(from.phase / pitch + 1e-8) + 1
      : Math.ceil(from.phase / pitch - 1e-8) - 1;
  for (let n = first; sign * (n * pitch - to.phase) <= 1e-8; n += sign) {
    const at = roll(
      from,
      ((n * pitch - from.phase) *
        (from.rig.left.radius + from.rig.right.radius)) /
        2,
    );
    for (const side of sides)
      out.push({
        ...contact(at, side),
        h: at.h + (from.flipped ? Math.PI : 0),
        ink: from.rig[side].ink,
        side,
        tooth: n,
      });
  }
  return out;
}
export function advance(p: Print, distance: number): Print {
  if (!Number.isFinite(distance) || Math.abs(distance) < 0.00001) return p;
  const steps = Math.ceil(Math.abs(distance) / 3),
    delta = distance / steps,
    added: Frame[] = [];
  let cur: Pose = last(p),
    edge = false;
  for (let i = 0; i < steps; i++) {
    let nxt = roll(cur, delta);
    if (!allowed(nxt)) {
      let lo = 0,
        hi = 1;
      for (let j = 0; j < 20; j++) {
        const v = (lo + hi) / 2;
        if (allowed(roll(cur, delta * v))) lo = v;
        else hi = v;
      }
      nxt = roll(cur, delta * lo);
      edge = true;
    }
    if (Math.abs(nxt.phase - cur.phase) > 1e-7)
      added.push({ ...nxt, marks: marksBetween(cur, nxt), fitted: false });
    cur = nxt;
    if (edge) break;
  }
  return { frames: [...p.frames, ...added], edge };
}
export function refit(p: Print, rig: Rig, flip = false): Print {
  const old = last(p);
  if (
    !flip &&
    old.rig.left.radius === rig.left.radius &&
    old.rig.right.radius === rig.right.radius &&
    old.rig.left.ink === rig.left.ink &&
    old.rig.right.ink === rig.right.ink
  )
    return p;
  const next = {
    ...old,
    rig,
    phase: flip ? -old.phase : old.phase,
    flipped: flip ? !old.flipped : old.flipped,
    fitted: true,
    marks: [],
  };
  if (!allowed(next)) return { ...p, edge: true };
  return { frames: [...p.frames, next], edge: false };
}
export function nextInk(rig: Rig, side: Side): Ink {
  const inks: Ink[] = ['leaf', 'dots', 'flower', 'crescent'],
    other = side === 'left' ? 'right' : 'left',
    idx = inks.indexOf(rig[side].ink);
  return (
    inks.find((_, i) => i > idx && inks[i] !== rig[other].ink) ??
    inks.find((x) => x !== rig[other].ink) ??
    'leaf'
  );
}
export function reached(g: Garden, p: Pose) {
  return gates[g].findIndex(
    (q) => Math.hypot(p.x - q.x, p.y - q.y) <= gateReach,
  );
}
export function gripTravel(
  start: Pose,
  grip: Point,
  pointer: Point,
  previous: number,
) {
  const k = curvature(start.rig);
  if (!k)
    return (
      (pointer.x - grip.x) * Math.cos(start.h) +
      (pointer.y - grip.y) * Math.sin(start.h)
    );
  const cx = start.x - Math.sin(start.h) / k,
    cy = start.y + Math.cos(start.h) / k;
  const initial = Math.atan2(grip.y - cy, grip.x - cx),
    now = Math.atan2(pointer.y - cy, pointer.x - cx);
  let da = now - initial - k * previous;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  return previous + da / k;
}
