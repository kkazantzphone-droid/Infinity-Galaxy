export type Dancer = 'fox' | 'moth';
export type Pair = 0 | 1;
export type Paper = 'bright' | 'dark';
export type Point = { x: number; y: number };
export const centre = { x: 310, y: 193 },
  radius = 100,
  turn = 2 * Math.PI,
  crankRadius = 42,
  tabRadius = 112,
  friction = 0.18;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));
export const target = (d: Dancer) => (d === 'fox' ? 0.62 : 0.28);
export const poles = {
  fox: ['#7d264e', '#fed67b'],
  moth: ['#283767', '#95ebe0'],
} as const;
function linear(byte: number) {
  const s = byte / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
function display(r: number) {
  const s = r <= 0.0031308 ? 12.92 * r : 1.055 * r ** (1 / 2.4) - 0.055;
  return Math.round(255 * clamp(s, 0, 1))
    .toString(16)
    .padStart(2, '0');
}
export function paint(d: Dancer, t: number) {
  const [lo, hi] = poles[d];
  return (
    '#' +
    [1, 3, 5]
      .map((i) => {
        const a = linear(parseInt(lo.slice(i, i + 2), 16)),
          b = linear(parseInt(hi.slice(i, i + 2), 16));
        return display(a + (b - a) * t);
      })
      .join('')
  );
}
export function stock(pair: Pair, side: Paper) {
  const bright = side === 'bright',
    mean = bright ? (pair === 0 ? 0.91 : 0.77) : pair === 0 ? 0.09 : 0.18,
    contrast = bright ? -0.2 : 0.2;
  return { base: mean - 0.16 * contrast, accent: mean + 0.84 * contrast };
}
export function rays(side: Paper) {
  return Array.from({ length: 8 }, (_, i) => {
    const mid =
      side === 'bright'
        ? (i + 0.5) / 8
        : (Math.floor(i / 2) + (i % 2 ? 0.66 : 0.34)) / 4;
    return [mid - 0.01, mid + 0.01] as const;
  });
}
export function exposed(side: Paper, f: number) {
  const start = side === 'bright' ? 1 - f : f;
  return rays(side).reduce(
    (sum, [a, b]) => sum + Math.max(0, Math.min(1, b) - Math.max(start, a)),
    0,
  );
}
export function reflectance(pair: Pair, f: number) {
  return (['bright', 'dark'] as const).reduce((sum, side) => {
    const v = stock(pair, side),
      size = side === 'bright' ? f : 1 - f;
    return sum + v.base * size + (v.accent - v.base) * exposed(side, f);
  }, 0);
}
export function mixPaint(d: Dancer, pair: Pair, f: number) {
  const paints = (['bright', 'dark'] as const).flatMap((side) => {
    const { base, accent } = stock(pair, side),
      full = side === 'bright' ? f : 1 - f,
      ray = exposed(side, f);
    return [
      { color: paint(d, base), area: full - ray },
      { color: paint(d, accent), area: ray },
    ];
  });
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        display(
          paints.reduce(
            (v, p) =>
              v + p.area * linear(parseInt(p.color.slice(i, i + 2), 16)),
            0,
          ),
        ),
      )
      .join('')
  );
}
export const at = (a: number, r: number): Point => ({
  x: centre.x + r * Math.cos(a),
  y: centre.y + r * Math.sin(a),
});
export const signed = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
export type Reading = {
  fraction: number;
  pair: Pair;
  mix: number;
  shaft: number;
  omega: number;
};
export type Job = {
  dancer: Dancer;
  handle: number;
  pair: Pair;
  fraction: number;
  shaft: number;
  omega: number;
  sample: Reading | null;
};
export const make = (dancer: Dancer): Job => ({
  dancer,
  handle: 0,
  pair: 0,
  fraction: 0.12,
  shaft: 0,
  omega: 0,
  sample: null,
});
export const fixed = (g: Job) => g.shaft - Math.PI / 2;
export const seam = (g: Job) => fixed(g) + g.fraction * turn;
export const crank = (g: Job) => g.handle + (105 * Math.PI) / 180;
export const matching = (g: Job) =>
  !!g.sample && Math.abs(g.sample.mix - target(g.dancer)) <= 0.046;
export function adjust(g: Job, f: number): Job {
  return { ...g, fraction: clamp(f, 0.06, 0.94), omega: 0, sample: null };
}
export function drive(g: Job, delta: number): Job {
  const omega = clamp(g.omega + delta * 4, -14, 14),
    shaft = g.shaft + delta;
  const next = { ...g, omega, shaft, handle: g.handle + delta };
  if (Math.abs(omega) >= 5)
    next.sample = {
      pair: g.pair,
      fraction: g.fraction,
      mix: reflectance(g.pair, g.fraction),
      omega,
      shaft,
    };
  return next;
}
export function elapsed(g: Job, seconds: number): Job {
  if (!g.omega || seconds <= 0) return g;
  const dt = Math.min(seconds, Math.log(Math.abs(g.omega) / 0.15) / friction);
  if (dt <= 0) return { ...g, omega: 0 };
  const fall = Math.exp(-friction * dt),
    speed = g.omega * fall;
  return {
    ...g,
    shaft: g.shaft + (g.omega - speed) / friction,
    omega: Math.abs(speed) <= 0.1500001 ? 0 : speed,
  };
}
export function film(omega: number) {
  const p = clamp((Math.abs(omega) - 0.45) / 1.35, 0, 1);
  return p * p * (3 - 2 * p);
}
export function sector(a: number, b: number, r = radius) {
  const first = at(a, r),
    last = at(b, r);
  return `M${centre.x} ${centre.y}L${first.x} ${first.y}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${last.x} ${last.y}Z`;
}
