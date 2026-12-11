export type Lamp = 'sun' | 'bell';
export type Point = { x: number; y: number };
export type Reed = { x: number; top: number; bottom: number };
export const reeds: Record<Lamp, [Reed, Reed]> = {
  sun: [
    { x: 245, top: 128, bottom: 259 },
    { x: 381, top: 178, bottom: 291 },
  ],
  bell: [
    { x: 245, top: 152, bottom: 282 },
    { x: 381, top: 100, bottom: 238 },
  ],
};
export const gates: Record<Lamp, Point> = {
  sun: { x: 504, y: 172 },
  bell: { x: 504, y: 236 },
};
export const radius = 7,
  body = 16;
const pi = Math.PI;
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(n, b));
const plus = (p: Point, v: Point, t = 1): Point => ({
  x: p.x + t * v.x,
  y: p.y + t * v.y,
});
const direction = (a: number): Point => ({ x: Math.cos(a), y: Math.sin(a) });
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const perimeter = (r: Reed) => 2 * (r.bottom - r.top + pi * radius);
export function rim(r: Reed, s: number) {
  const h = r.bottom - r.top,
    c = pi * radius,
    l = perimeter(r);
  let t = ((s % l) + l) % l;
  if (t < c)
    return plus({ x: r.x, y: r.top }, direction(pi + t / radius), radius);
  t -= c;
  if (t < h) return { x: r.x + radius, y: r.top + t };
  t -= h;
  if (t < c)
    return plus({ x: r.x, y: r.bottom }, direction(t / radius), radius);
  t -= c;
  return { x: r.x - radius, y: r.bottom - t };
}
function station(r: Reed, p: Point) {
  const c = pi * radius,
    h = r.bottom - r.top;
  if (p.y < r.top)
    return (Math.atan2(p.y - r.top, p.x - r.x) + 2 * pi - pi) * radius;
  if (p.y > r.bottom)
    return c + h + radius * Math.atan2(p.y - r.bottom, p.x - r.x);
  return p.x >= r.x ? c + p.y - r.top : 2 * c + h + r.bottom - p.y;
}
export function surfaceDistance(r: Reed, p: Point) {
  return Math.hypot(p.x - r.x, p.y - clamp(p.y, r.top, r.bottom)) - radius;
}
export function strike(r: Reed, o: Point, v: Point, length: number) {
  const candidates: number[] = [];
  if (Math.abs(v.x) > 0.00001)
    for (const edge of [r.x - radius, r.x + radius]) {
      const t = (edge - o.x) / v.x,
        y = o.y + t * v.y;
      if (y >= r.top && y <= r.bottom) candidates.push(t);
    }
  for (const cy of [r.top, r.bottom]) {
    const dx = o.x - r.x,
      dy = o.y - cy,
      b = dx * v.x + dy * v.y,
      disc = b * b - dx * dx - dy * dy + radius * radius;
    if (disc < 0) continue;
    for (const t of [-b - Math.sqrt(disc), -b + Math.sqrt(disc)]) {
      const y = o.y + t * v.y;
      if (cy === r.top ? y <= cy + 0.00001 : y >= cy - 0.00001)
        candidates.push(t);
    }
  }
  const t = Math.min(
    ...candidates.filter((q) => q >= -0.00001 && q <= length + 0.00001),
  );
  return Number.isFinite(t)
    ? { at: plus(o, v, Math.max(0, t)), distance: Math.max(0, t) }
    : null;
}
export type Frame = { x: number; y: number; heading: number; sweep: number };
export type Touch = { wall: number; at: Point; s: number };
export type Bristle = {
  side: number;
  index: number;
  length: number;
  points: Point[];
  touch: Touch | null;
};
export function bristles(k: Lamp, f: Frame): Bristle[] {
  const all: Bristle[] = [],
    face = direction(f.heading),
    normal = { x: -face.y, y: face.x };
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const length = [59, 52, 40][i] ?? 40;
      let start = plus(
        plus(f, face, 9 - i * 2),
        normal,
        side * (3.4 + i * 0.7),
      );
      const points = [start];
      let touch: Touch | null = null,
        remaining = length;
      for (let j = 0; j < 3; j++) {
        const v = direction(
            f.heading + ((side * (22 + i * 19 + j * 4) + f.sweep) * pi) / 180,
          ),
          step = length / 3;
        const hit = reeds[k]
          .map((r, wall) => ({ wall, hit: strike(r, start, v, step) }))
          .filter((a) => a.hit !== null)
          .sort(
            (a, b) =>
              (a.hit?.distance ?? Infinity) - (b.hit?.distance ?? Infinity),
          )[0];
        if (hit?.hit) {
          const r = reeds[k][hit.wall];
          if (!r) break;
          const contact = hit.hit.at,
            s = station(r, contact);
          remaining -= hit.hit.distance;
          points.push(contact);
          touch = { wall: hit.wall, at: contact, s };
          const a = rim(r, s - 0.01),
            b = rim(r, s + 0.01);
          const sign = (b.x - a.x) * v.x + (b.y - a.y) * v.y >= 0 ? 1 : -1;
          const steps = Math.max(1, Math.ceil(remaining / 1.5));
          for (let n = 1; n <= steps; n++) {
            const q = rim(r, s + (sign * remaining * n) / steps);
            points.push(q);
            const nx = q.x - r.x,
              ny = q.y - clamp(q.y, r.top, r.bottom);
            if (nx * v.x + ny * v.y >= 0 && n < steps) {
              points.push(plus(q, v, remaining * (1 - n / steps)));
              break;
            }
          }
          break;
        }
        start = plus(start, v, step);
        points.push(start);
        remaining -= step;
      }
      all.push({ side, index: i, length, points, touch });
    }
  return all;
}
export type Journey = {
  frames: Frame[];
  marks: [number[], number[]];
  seen: [Record<number, number>, Record<number, number>];
  blocked: boolean;
};
export const fresh = (): Journey => ({
  frames: [{ x: 175, y: 206, heading: 0, sweep: 0 }],
  marks: [[], []],
  seen: [{}, {}],
  blocked: false,
});
export const last = (j: Journey) =>
  j.frames.at(-1) ?? { x: 175, y: 206, heading: 0, sweep: 0 };
function copyJourney(j: Journey): Journey {
  return {
    frames: [...j.frames],
    marks: [[...j.marks[0]], [...j.marks[1]]],
    seen: [{ ...j.seen[0] }, { ...j.seen[1] }],
    blocked: false,
  };
}
function appendFrame(k: Lamp, j: Journey, f: Frame) {
  for (const b of bristles(k, f)) {
    const t = b.touch;
    if (!t) continue;
    const bins = j.marks[t.wall],
      times = j.seen[t.wall];
    if (!bins || !times) continue;
    const bucket = Math.floor(t.s / 5);
    if (times[bucket] === undefined) {
      times[bucket] = j.frames.length;
      bins.push(bucket);
      bins.sort((a, b) => a - b);
    }
  }
  j.frames.push(f);
}
export function move(k: Lamp, j: Journey, dx: number, dy: number): Journey {
  const length = Math.hypot(dx, dy);
  if (length < 0.1) return j;
  const count = Math.ceil(length / 4),
    heading = Math.atan2(dy, dx);
  const out = copyJourney(j);
  let bumped = false;
  const face = direction(heading);
  for (let i = 0; i < count; i++) {
    const before = last(out),
      p = {
        x: clamp(before.x + dx / count, 84, 550),
        y: clamp(before.y + dy / count, 56, 348),
      };
    for (const [behind, radiusBody] of [
      [17, 15],
      [0, body],
    ] as const)
      for (const r of reeds[k]) {
        const q = plus(p, face, -behind),
          cy = clamp(q.y, r.top, r.bottom),
          v = { x: q.x - r.x, y: q.y - cy },
          d = Math.hypot(v.x, v.y);
        if (d < radiusBody + radius) {
          bumped = true;
          const u =
            d > 0
              ? { x: v.x / d, y: v.y / d }
              : { x: Math.cos(heading + pi), y: Math.sin(heading + pi) };
          p.x += u.x * (radiusBody + radius - d);
          p.y += u.y * (radiusBody + radius - d);
        }
      }
    if (dist(before, p) > 0.025 || Math.abs(before.heading - heading) > 0.00001)
      appendFrame(k, out, { ...p, heading, sweep: before.sweep });
  }
  return { ...out, blocked: bumped };
}
export function feel(k: Lamp, j: Journey): Journey {
  const f = last(j);
  const result = copyJourney(j);
  appendFrame(k, result, {
    ...f,
    sweep: f.sweep === 0 ? -22 : f.sweep === -22 ? 22 : 0,
  });
  return result;
}
export const reached = (k: Lamp, j: Journey) => dist(gates[k], last(j)) <= 34;
export const ready = (k: Lamp, j: Journey) =>
  reached(k, j) && j.marks.every((v) => v.length > 0);
export const dots = (p: Point[]) =>
  p.map((q) => q.x.toFixed(3) + ',' + q.y.toFixed(3)).join(' ');
