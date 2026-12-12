export type Stage = 0 | 1;
export type P = { x: number; y: number };
export const trackY = 244;
export const reels = [
  { radius: 38, hub: 13, origin: 168, goal: 264 },
  { radius: 42, hub: 26, origin: 302, goal: 243 },
] as const;
export type Reel = { x: number; spin: number };
export const fresh = (stage: Stage): Reel => ({
  x: reels[stage].origin,
  spin: 0,
});
export const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(v, hi));
export const rad = (a: number) => (a * Math.PI) / 180;
export const deg = (a: number) => (a * 180) / Math.PI;
export const critical = (stage: Stage) =>
  deg(Math.acos(reels[stage].hub / reels[stage].radius));
export const torque = (stage: Stage, angle: number, tension: number) =>
  tension * (reels[stage].radius * Math.cos(rad(angle)) - reels[stage].hub);
export const baseLength = 91;
export function geometry(
  stage: Stage,
  reel: Reel,
  angle: number,
  length = baseLength,
) {
  const spec = reels[stage],
    phi = rad(angle),
    u = { x: Math.cos(phi), y: -Math.sin(phi) },
    centre = { x: reel.x, y: trackY - spec.radius };
  const pin = {
    x: centre.x + spec.hub * Math.sin(phi),
    y: centre.y + spec.hub * Math.cos(phi),
  };
  return {
    centre,
    pin,
    u,
    hand: { x: pin.x + length * u.x, y: pin.y + length * u.y },
  };
}
export function lineAt(stage: Stage, reel: Reel, hand: P) {
  const spec = reels[stage],
    dx = hand.x - reel.x,
    dy = hand.y - (trackY - spec.radius),
    d = Math.hypot(dx, dy);
  const angle = deg(
    Math.atan2(-dy, dx) +
      Math.asin(clamp(spec.hub / Math.max(d, 0.001), -1, 1)),
  );
  return { angle, length: Math.sqrt(Math.max(0, d * d - spec.hub * spec.hub)) };
}
export function aim(stage: Stage, reel: Reel, point: P) {
  const line = lineAt(stage, reel, point);
  return {
    angle: clamp(line.angle, 9, 86),
    stretch: clamp(line.length - baseLength, 0, 66),
  };
}
export type Frame = {
  reel: Reel;
  hand: P;
  angle: number;
  length: number;
  tension: number;
  arm: number;
};
export function tug(
  stage: Stage,
  initial: Reel,
  angle: number,
  strength: number,
) {
  const spec = reels[stage],
    origin = geometry(stage, initial, angle),
    dt = 0.0125;
  let reel = { ...initial },
    v = 0;
  const frames: Frame[] = [];
  for (let i = 0; i <= 120; i++) {
    const t = i * dt,
      progress = Math.min(1, t / 0.5),
      advance = strength * progress * progress * (3 - 2 * progress);
    const hand = {
      x: origin.hand.x + origin.u.x * advance,
      y: origin.hand.y + origin.u.y * advance,
    };
    const line = lineAt(stage, reel, hand);
    // A roll winds the ribbon on its hub. A change of tangent moves the
    // departure point around the hub by the corresponding arc length.
    const paid =
      baseLength -
      spec.hub * (reel.spin - initial.spin + rad(line.angle - angle));
    const tension = Math.max(0, line.length - paid) * 18;
    const moment = torque(stage, line.angle, tension);
    const frame = {
      reel: { ...reel },
      hand,
      angle: line.angle,
      length: line.length,
      tension,
      arm: torque(stage, line.angle, 1),
    };
    if (i % 3 === 0) frames.push(frame);
    if (i === 120) break;
    const dx =
      (v + (moment / (spec.radius * 1.52)) * dt) * Math.exp(-2.3 * dt) * dt;
    const nx = clamp(reel.x + dx, 58, 420);
    v = Math.abs(nx - (reel.x + dx)) < 0.00001 ? dx / dt : 0;
    reel = { x: nx, spin: initial.spin + (nx - initial.x) / spec.radius };
  }
  return frames;
}
export function parked(stage: Stage, reel: Reel) {
  return Math.abs(reel.x - reels[stage].goal) <= 16;
}
