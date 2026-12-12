export type Side = 0 | 1;
export type Size = 0 | 1 | 2;
export type Point = { x: number; y: number };
export const width = 196,
  height = 127,
  ground = 239,
  baseX = 172;
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(b, n));
const rad = Math.PI / 180;
export const sizes: readonly [number, number, number] = [
  Math.sqrt(width ** 2 + height ** 2 - 2 * width * height * Math.sin(24 * rad)),
  Math.hypot(width, height),
  Math.sqrt(width ** 2 + height ** 2 + 2 * width * height * Math.sin(24 * rad)),
];
export type Stall = {
  theta: number;
  side: Side;
  size: Size;
  aim: number;
  hooked: boolean;
  locked: boolean;
  awning: Side;
  draped: boolean;
  loads: number;
  tested: boolean;
};
export const fresh = (i: Side): Stall => ({
  theta: i ? -8 : 8,
  side: i,
  size: 1,
  aim: -90,
  hooked: false,
  locked: false,
  awning: i,
  draped: false,
  loads: 0,
  tested: false,
});
export function corners(theta: number) {
  const dx = height * Math.sin(theta * rad),
    dy = height * Math.cos(theta * rad);
  const left = { x: baseX, y: ground },
    right = { x: baseX + width, y: ground };
  return {
    left,
    right,
    topLeft: { x: left.x + dx, y: ground - dy },
    topRight: { x: right.x + dx, y: ground - dy },
  };
}
export function diagonal(s: Stall) {
  const c = corners(s.theta),
    a = s.side ? c.right : c.left,
    b = s.side ? c.topLeft : c.topRight;
  return {
    a,
    b,
    length: Math.hypot(b.x - a.x, b.y - a.y),
    heading: Math.atan2(b.y - a.y, b.x - a.x) / rad,
  };
}
export function end(s: Stall) {
  const d = diagonal(s);
  return {
    x: d.a.x + sizes[s.size] * Math.cos(s.aim * rad),
    y: d.a.y + sizes[s.size] * Math.sin(s.aim * rad),
  };
}
export function tilt(s: Stall, theta: number): Stall {
  return s.locked ? s : { ...s, theta: clamp(theta, -36, 36), tested: false };
}
export function choose(s: Stall, size: Size, side: Side = s.side): Stall {
  return s.locked
    ? s
    : { ...s, size, side, hooked: false, aim: side ? -124 : -56 };
}
export function hook(s: Stall): Stall {
  return s.locked ? s : { ...s, hooked: true, aim: s.side ? -124 : -56 };
}
export function pointAt(s: Stall, p: Point): Stall {
  if (!s.hooked || s.locked) return s;
  const { a } = diagonal(s);
  return { ...s, aim: Math.atan2(p.y - a.y, p.x - a.x) / rad };
}
export function fasten(s: Stall): Stall {
  if (!s.hooked || s.locked) return s;
  const { b } = diagonal(s),
    tip = end(s);
  if (Math.hypot(tip.x - b.x, tip.y - b.y) > 6) return s;
  // The final snug pin moves the free frame the last few millimetres onto the exact triangle.
  const sine =
    ((sizes[s.size] ** 2 - width ** 2 - height ** 2) / (2 * width * height)) *
    (s.side ? -1 : 1);
  const theta = Math.asin(clamp(sine, -1, 1)) / rad;
  const next = { ...s, theta, locked: true };
  return { ...next, aim: diagonal(next).heading };
}
export function load(s: Stall): Stall {
  if (s.locked)
    return { ...s, tested: true, loads: s.loads >= 3 ? 1 : s.loads + 1 };
  return { ...s, theta: s.theta < 0 ? -36 : 36, loads: 0, tested: false };
}
export const unhook = (s: Stall): Stall => ({
  ...s,
  locked: false,
  hooked: false,
  tested: false,
  draped: false,
  loads: 0,
});
