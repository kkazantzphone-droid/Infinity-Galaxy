import { axle, pedal, type Rig } from './tow';
export const start: Rig = { x: 22, y: 13, heading: 0, trailer: 0 };
export const bays = [
  { x: 13.3, y: 11.5, angle: 0.85 },
  { x: 13.3, y: 14.5, angle: -0.85 },
] as const;
export type Trip = { poses: Rig[]; reverse: boolean };
export const fresh = (): Trip => ({ poses: [start], reverse: false });
export function lastPose(t: Trip) {
  return t.poses.at(-1) ?? start;
}
export function step(t: Trip, steer: number, direction: number): Trip {
  const initial = lastPose(t);
  let p = initial;
  const poses = [];
  for (let i = 0; i < 4; i++) {
    const next = pedal(p, steer, direction * 0.25),
      a = axle(next);
    if (
      next === p ||
      [a, next].some((v) => v.x < 4 || v.x > 27 || v.y < 7 || v.y > 19)
    )
      break;
    poses.push(next);
    p = next;
  }
  return p === initial
    ? t
    : { poses: [...t.poses, ...poses], reverse: direction < 0 };
}
export function docked(t: Trip, round: number) {
  const p = lastPose(t),
    a = axle(p),
    b = bays[round === 0 ? 0 : 1];
  return (
    t.reverse &&
    Math.hypot(a.x - b.x, a.y - b.y) < 0.95 &&
    Math.cos(p.trailer - b.angle) > 0.9
  );
}
