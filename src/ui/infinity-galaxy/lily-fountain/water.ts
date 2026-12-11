export type Flower = 'buttercup' | 'lily';
export type Point = { x: number; y: number };
export const cups: Record<Flower, { x: number; rim: number }> = {
  buttercup: { x: 385, rim: 19 },
  lily: { x: 503, rim: 20 },
};
export const pivot = { x: 220, y: 259 };
export const waterline = 264;
export const handleX = (opening: number) => 118 + 58 * opening;
export const limit = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(n, max));
export type Pump = {
  opening: number;
  charge: number;
  valve: 'inlet' | 'outlet' | 'rest';
};
export const freshPump = (): Pump => ({ opening: 1, charge: 0, valve: 'rest' });
// Air crosses the outlet only on the compression stroke. The reservoir holds it on the return.
export function stroke(p: Pump, opening: number): Pump {
  const next = limit(opening, 0, 1),
    delta = p.opening - next;
  if (Math.abs(delta) < 1e-8) return p;
  return {
    opening: next,
    charge: limit(p.charge + Math.max(0, delta), 0, 2.6),
    valve:
      delta > 0 && p.charge < 2.6 ? 'outlet' : delta < 0 ? 'inlet' : 'rest',
  };
}
export const degrees = (a: number) => (a * Math.PI) / 180;
export const mouth = (a: number): Point => ({
  x: pivot.x + 34 * Math.cos(degrees(a)),
  y: pivot.y - 34 * Math.sin(degrees(a)),
});
export type Arc = {
  angle: number;
  charge: number;
  speed: number;
  duration: number;
  end: number;
};
export function arc(angle: number, charge: number): Arc {
  const speed = Math.sqrt(23000 * Math.max(0, charge)),
    theta = degrees(angle),
    vy = speed * Math.sin(theta),
    start = mouth(angle);
  const duration =
    (vy + Math.sqrt(vy * vy + 392 * (waterline - start.y))) / 196;
  return {
    angle,
    charge,
    speed,
    duration,
    end: start.x + speed * Math.cos(theta) * duration,
  };
}
export function at(a: Arc, t: number): Point {
  const time = limit(t, 0, a.duration),
    start = mouth(a.angle),
    theta = degrees(a.angle);
  return {
    x: start.x + a.speed * Math.cos(theta) * time,
    y: start.y - a.speed * Math.sin(theta) * time + 98 * time * time,
  };
}
// A quadratic Bézier with the middle control at the intersection of the end tangents
// is exactly the projected water parabola, including a partial flight.
export function path(a: Arc, time = a.duration) {
  const t = limit(time, 0, a.duration),
    start = mouth(a.angle),
    end = at(a, t),
    k = (a.speed * t) / 2;
  return (
    'M' +
    start.x +
    ' ' +
    start.y +
    ' Q' +
    (start.x + k * Math.cos(degrees(a.angle))) +
    ' ' +
    (start.y - k * Math.sin(degrees(a.angle))) +
    ' ' +
    end.x +
    ' ' +
    end.y
  );
}
export function landing(x: number): Flower | null {
  for (const f of ['buttercup', 'lily'] as const)
    if (Math.abs(x - cups[f].x) <= cups[f].rim) return f;
  return null;
}
export type Dose = { source: Arc; time: number; cut: number };
export const interval = 0.04,
  fullTime = 0.48;
export function openTap(angle: number, q: number): Dose | null {
  return q <= 0.015
    ? null
    : { source: arc(angle, q), time: 0, cut: Math.min(fullTime, q * 4) };
}
export function packets(d: Dose) {
  if (d.cut <= 0) return [];
  const count = Math.floor((d.cut + 1e-7) / interval);
  return Array.from({ length: count + 1 }, (_, i) => ({
    start: i * interval,
    arc: arc(
      d.source.angle,
      Math.max(0, d.source.charge - i * interval * 0.25),
    ),
  })).filter((p) => p.arc.charge > 0.001);
}
export function finishTime(d: Dose) {
  return Math.max(0, ...packets(d).map((p) => p.start + p.arc.duration));
}
export const remaining = (d: Dose) =>
  Math.max(0, d.source.charge - 0.25 * Math.min(d.time, d.cut));
export const advance = (d: Dose, dt: number): Dose => ({
  ...d,
  time: Math.min(finishTime(d), d.time + Math.max(0, dt)),
});
export type Keepsake = { flower: Flower; arc: Arc };
export function harvest(d: Dose, saved: Keepsake[]) {
  const found = [...saved];
  for (const p of packets(d)) {
    const f = landing(p.arc.end);
    if (
      f &&
      d.time + 1e-7 >= p.start + p.arc.duration &&
      !found.some((k) => k.flower === f)
    )
      found.push({ flower: f, arc: p.arc });
  }
  return found.length === saved.length ? saved : found;
}
