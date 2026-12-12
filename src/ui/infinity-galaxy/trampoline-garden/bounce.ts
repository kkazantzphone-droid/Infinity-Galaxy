export type Setup = { x: number; depth: number };
export type Point = { x: number; y: number };
export const C = 270,
  LEFT = 160,
  RIGHT = 380,
  TOP = 191,
  G = 500,
  TENSION = 1200;
export const cups = [
  { x: 387, y: 159, r: 28 },
  { x: 157, y: 148, r: 26 },
] as const;
export type Cup = (typeof cups)[number];
export const ready = (): Setup => ({ x: C, depth: 0 });
export const shape = (x: number, depth: number): Setup => ({
  x: Math.max(C - 60, Math.min(C + 60, x)),
  depth: Math.max(0, Math.min(89, depth)),
});
export const surface = (c: Cup, x: number) => c.y - 7 * ((x - c.x) / c.r) ** 2;
export function spring({ x, depth }: Setup) {
  const a = Math.hypot(x - LEFT, depth),
    b = Math.hypot(RIGHT - x, depth);
  const extra = Math.max(0, a + b - (RIGHT - LEFT)),
    energy = TENSION * extra,
    dx = (RIGHT - x) / b - (x - LEFT) / a,
    dy = -(depth / a + depth / b),
    mag = Math.hypot(dx, dy),
    speed = Math.sqrt(2 * energy);
  const vx = mag ? (speed * dx) / mag : 0,
    vy = mag ? (speed * dy) / mag : 0,
    kick = vy < 0 ? (-2 * depth) / vy : 0;
  return { a, b, extra, energy, vx, vy, kick, takeoff: x + (vx * kick) / 2 };
}
export type Flight = ReturnType<typeof shoot>;
export function shoot(s: Setup, c: Cup) {
  const drive = spring(s),
    { vx, vy, takeoff } = drive;
  const air = (t: number): Point => ({
    x: takeoff + vx * t,
    y: TOP + vy * t + (G * t * t) / 2,
  });
  const falling = (y: number) => {
    const d = vy * vy + 2 * G * (y - TOP);
    return d < 0 ? null : (-vy + Math.sqrt(d)) / G;
  };
  const bedTime = falling(TOP) ?? 0,
    bedX = air(bedTime).x,
    landsOnBed = bedX >= LEFT && bedX <= RIGHT;
  let finish = landsOnBed ? bedTime : (falling(269) ?? 0),
    kind: 'flower' | 'mat' | 'cushion' = landsOnBed ? 'mat' : 'cushion';
  // A curved hammock is met when the descending parabola crosses the woven seat.
  // Both surfaces are quadratic in time; use their root on the descending side.
  const k = 7 / (c.r * c.r),
    offset = takeoff - c.x,
    A = G / 2 + k * vx * vx,
    B = vy + 2 * k * offset * vx,
    D = TOP - c.y + k * offset * offset,
    disc = B * B - 4 * A * D;
  if (disc >= 0) {
    const t = (-B + Math.sqrt(disc)) / (2 * A),
      p = air(t);
    if (t > 0 && t < finish && vy + G * t > 0 && Math.abs(p.x - c.x) <= c.r) {
      kind = 'flower';
      finish = t;
    }
  }
  return {
    setup: { ...s },
    ...drive,
    kind,
    finish,
    duration: drive.kick + finish,
    land: air(finish),
  };
}
export function frame(f: Flight, time: number) {
  const t = Math.max(0, Math.min(time, f.duration));
  if (f.kick > 0 && t < f.kick) {
    const u = t / f.kick;
    return {
      x: f.setup.x + (f.vx * f.kick * u * u) / 2,
      y: TOP + f.setup.depth * (1 - u * u),
      phase: 'spring' as const,
    };
  }
  const a = t - f.kick;
  return {
    x: f.takeoff + f.vx * a,
    y: TOP + f.vy * a + (G * a * a) / 2,
    phase: t >= f.duration ? ('landed' as const) : ('air' as const),
  };
}
export function fabric(x: number, contact: Point) {
  if (x < LEFT || x > RIGHT) return TOP;
  return (
    TOP +
    Math.max(0, contact.y - TOP) *
      (x <= contact.x
        ? (x - LEFT) / (contact.x - LEFT)
        : (RIGHT - x) / (RIGHT - contact.x))
  );
}
