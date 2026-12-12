export type Kind = 'fox' | 'bird';
export type Point = { x: number; y: number };
export type Tool = Point & { angle: number; state: 'free' | 'line' | 'cloth' };
export type Job = {
  kind: Kind;
  tools: [Tool, Tool];
  mode: 'rack' | 'hang' | 'fall';
  ink: boolean;
};
export const rope = 188,
  centre = 368,
  half = 88,
  tip = 48,
  full = 27;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));
export const rad = (a: number) => (a * Math.PI) / 180;
export const deg = (a: number) => (a * 180) / Math.PI;
export const openEnough = (angle: number, radius: number) =>
  0.8 * Math.cos(rad(angle)) + tip * Math.sin(rad(angle)) >= radius;
export function make(kind: Kind): Job {
  return {
    kind,
    mode: 'rack',
    ink: false,
    tools: [
      { x: 219, y: 110, angle: 0, state: 'free' },
      { x: 534, y: 110, angle: 0, state: 'free' },
    ],
  };
}
export const getTool = (j: Job, i: number) => j.tools[i === 1 ? 1 : 0];
export function update(j: Job, i: number, tool: Tool): Job {
  const tools: [Tool, Tool] = [...j.tools];
  tools[i] = tool;
  const mode =
    j.mode === 'hang' && !tools.some((t) => t.state === 'cloth')
      ? 'fall'
      : j.mode;
  return { ...j, tools, mode };
}
export function spread(j: Job, i: number, angle = full) {
  return update(j, i, {
    ...getTool(j, i),
    angle: clamp(angle, 0, full),
    state: 'free',
  });
}
export function pins(j: Job) {
  return j.tools
    .filter((t) => t.state === 'cloth')
    .map((t) => t.x)
    .sort((a, b) => a - b);
}
export const height = (k: Kind) => (k === 'fox' ? 113 : 131);
export const registration = (k: Kind) =>
  k === 'fox'
    ? { x: 159, span: 240, mx: 159.9, my: 157.7 }
    : { x: 158.5, span: 267, mx: 157.6, my: 111.1 };
export const materialCentre = (k: Kind) => {
  const a = registration(k);
  return {
    x: ((a.mx - a.x) * 2 * half) / a.span,
    y: ((a.my - 22) * height(k)) / 283,
  };
};
export function hanging(j: Job) {
  const p = pins(j),
    c = materialCentre(j.kind);
  const pivot = p[0] ?? centre;
  const a =
    j.mode === 'hang' && p.length === 1
      ? deg(Math.atan2(centre + c.x - pivot, c.y))
      : 0;
  const co = Math.cos(rad(a)),
    si = Math.sin(rad(a));
  const top = j.mode === 'fall' ? 300 : rope;
  const place = (u: number, v: number) => ({
    x: pivot + (centre + u - pivot) * co - v * si,
    y: top + (centre + u - pivot) * si + v * co,
  });
  return { p, pivot, angle: a, top, place, com: place(c.x, c.y) };
}
export function sag(j: Job, u: number) {
  const p = pins(j);
  if (j.mode !== 'hang' || p.length !== 2) return 0;
  const x = centre + u,
    lo = p[0] ?? centre,
    hi = p[1] ?? centre;
  if (x <= lo || x >= hi)
    return 0.1 * Math.min(Math.abs(x - lo), Math.abs(x - hi));
  return 0.0032 * (x - lo) * (hi - x);
}
export function clothAt(j: Job, x: number) {
  if (j.mode === 'fall' || Math.abs(x - centre) > half - 4) return false;
  if (j.mode === 'rack') return true;
  const { p, angle, pivot } = hanging(j);
  return p.length === 2
    ? sag(j, x - centre) < 4
    : Math.abs((x - pivot) * Math.tan(rad(angle))) < 4;
}
export function carry(j: Job, i: number, x: number, y: number) {
  const t = getTool(j, i);
  if (t.state !== 'free') return j;
  x = clamp(x, 148, 553);
  y = clamp(y, 91, 157);
  const r = clothAt(j, x) ? 8.5 : 5.2;
  if (!openEnough(t.angle, r)) {
    const a = rad(t.angle),
      z = 0.8 * Math.cos(a) + tip * Math.sin(a),
      dy = tip * Math.cos(a) - 0.8 * Math.sin(a);
    y = Math.min(y, rope - dy - Math.sqrt(Math.max(0, r * r - z * z)));
  }
  return update(j, i, { ...t, x, y, state: 'free' });
}
export function close(j: Job, i: number): Job {
  const t = getTool(j, i),
    other = getTool(j, 1 - i);
  if (t.state !== 'free') return j;
  const fabric = clothAt(j, t.x),
    radius = fabric ? 8.5 : 5.2;
  const depth = rope - t.y;
  if (
    depth > tip - 3 ||
    depth < 26 ||
    !openEnough(t.angle, radius) ||
    (other.state !== 'free' && Math.abs(t.x - other.x) < 23)
  ) {
    return update(j, i, {
      ...t,
      angle: 0,
      y: Math.min(t.y, rope - tip - radius),
      state: 'free',
    });
  }
  const angle = deg(Math.asin((radius - 0.8) / depth));
  return update(j, i, { ...t, angle, state: fabric ? 'cloth' : 'line' });
}
export function test(j: Job): Job {
  return { ...j, mode: pins(j).length ? 'hang' : 'fall' };
}
export function tail(t: Tool, side = 1): Point {
  const a = rad(-t.angle),
    z = 38 * Math.cos(a) + 53 * Math.sin(a),
    dy = 38 * Math.sin(a) - 53 * Math.cos(a);
  return { x: t.x + side * 0.88 * z, y: t.y + dy - side * 0.28 * z };
}
