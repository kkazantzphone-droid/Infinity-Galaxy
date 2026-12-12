export type Guest = 'mouse' | 'owl';
export type Size = 'small' | 'large';
export type Stamp = 'leaf' | 'sun';
export type Point = { x: number; y: number };
export const capacities = { small: 3, large: 5 } as const;
export const centres = {
  small: { x: 218, y: 195 },
  large: { x: 379, y: 195 },
} as const;
export const kinds = ['small', 'large'] as const;
export const goal = (g: Guest) => (g === 'mouse' ? 6 : 7);
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const signed = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
export type Glass = { angle: number; a: number };
export type Scene = { time: number; small: Glass; large: Glass };
export type Event =
  | { kind: 'flow'; duration: number }
  | { kind: 'flip'; size: Size; sign: 1 | -1 };
export type Brew = { guest: Guest; stamp: Stamp; events: Event[] };
export const make = (guest: Guest): Brew => ({
  guest,
  stamp: guest === 'mouse' ? 'leaf' : 'sun',
  events: [],
});
export const initial = (): Scene => ({
  time: 0,
  small: { angle: 0, a: 3 },
  large: { angle: 0, a: 5 },
});
export const upper = (s: Size, g: Glass) =>
  Math.cos(g.angle) >= 0 ? g.a : capacities[s] - g.a;
export function nextEmpty(sc: Scene) {
  const running = kinds.map((k) => upper(k, sc[k])).filter((x) => x > 1e-8);
  return running.length ? Math.min(...running) : 0;
}
export function project(sc: Scene, e: Event, f = 1): Scene {
  const amount = clamp(f, 0, 1);
  if (e.kind === 'flip')
    return {
      ...sc,
      [e.size]: {
        ...sc[e.size],
        angle: sc[e.size].angle + e.sign * Math.PI * amount,
      },
    };
  const t = amount * e.duration;
  const pour = (s: Size) => {
    const g = sc[s],
      mass = Math.min(t, upper(s, g));
    return {
      ...g,
      a: clamp(g.a + (Math.cos(g.angle) >= 0 ? -mass : mass), 0, capacities[s]),
    };
  };
  return { time: sc.time + t, small: pour('small'), large: pour('large') };
}
export function frame(events: Event[], cursor = events.length) {
  let sc = initial();
  for (let i = 0; i < events.length && i < cursor; i++) {
    const e = events[i];
    if (e) sc = project(sc, e, Math.min(1, cursor - i));
  }
  return sc;
}
export function play(b: Brew, e: Event): Brew {
  if (e.kind === 'flow' && e.duration <= 0) return b;
  return { ...b, events: [...b.events, e] };
}
export function rotate(p: Point, a: number): Point {
  return {
    x: p.x * Math.cos(a) - p.y * Math.sin(a),
    y: p.x * Math.sin(a) + p.y * Math.cos(a),
  };
}
export const grip = (s: Size, a: number): Point => {
  const c = centres[s],
    q = rotate({ x: 0, y: -73 }, a);
  return { x: c.x + q.x, y: c.y + q.y };
};
export const chamber: Point[] = [
  { x: -25, y: -64 },
  { x: 25, y: -64 },
  { x: 31, y: -55 },
  { x: 30, y: -43 },
  { x: 24, y: -28 },
  { x: 4, y: -5 },
  { x: -4, y: -5 },
  { x: -24, y: -28 },
  { x: -30, y: -43 },
  { x: -31, y: -55 },
];
export function polygonArea(shape: Point[]) {
  let area = 0;
  shape.forEach((b, i) => {
    const a = shape[(i + shape.length - 1) % shape.length];
    if (a) area += a.x * b.y - b.x * a.y;
  });
  return Math.abs(area / 2);
}
export function beneath(points: Point[], height: number) {
  const clip: Point[] = [];
  points.forEach((b, i) => {
    const a = points[(i + points.length - 1) % points.length];
    if (!a) return;
    const ai = a.y >= height,
      bi = b.y >= height;
    if (ai !== bi) {
      const r = (height - a.y) / (b.y - a.y);
      clip.push({ x: a.x + (b.x - a.x) * r, y: height });
    }
    if (bi) clip.push(b);
  });
  return clip;
}
export function filling(s: Size, g: Glass, which: 'a' | 'b') {
  const second = which === 'b',
    mass = second ? capacities[s] - g.a : g.a,
    poly = chamber.map((p) =>
      rotate(
        { x: (p.x * capacities[s]) / 3, y: p.y },
        g.angle + (second ? Math.PI : 0),
      ),
    );
  if (mass <= 0) return { poly, sand: [] as Point[], mass };
  const volume = (polygonArea(poly) * 0.78 * mass) / capacities[s];
  let low = Math.min(...poly.map((p) => p.y)),
    high = Math.max(...poly.map((p) => p.y));
  for (let i = 0; i < 32; i++) {
    const h = (low + high) / 2;
    if (polygonArea(beneath(poly, h)) > volume) low = h;
    else high = h;
  }
  return { poly, sand: beneath(poly, (low + high) / 2), mass };
}
export const ink = (guest: Guest, time: number) => {
  const light = [251, 221, 162],
    dark = guest === 'mouse' ? [145, 58, 18] : [111, 43, 86],
    f = 1 - Math.exp(-Math.max(0, time) / 5.5);
  return (
    '#' +
    light
      .map((v, i) =>
        Math.round(v + ((dark[i] ?? v) - v) * f)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
export function hint(
  sc: Scene,
  guest: Guest,
): 'next' | 'small' | 'large' | 'serve' | 'undo' {
  if (sc.time === goal(guest)) return 'serve';
  if (sc.time > goal(guest)) return 'undo';
  const sum = nextEmpty(sc);
  if (guest === 'mouse' && sc.time === 3 && upper('large', sc.large) === 2)
    return 'large';
  if (guest === 'owl' && sc.time === 3 && upper('small', sc.small) === 0)
    return 'small';
  if (guest === 'owl' && sc.time === 5 && upper('small', sc.small) === 1)
    return 'small';
  return sum > 0 ? 'next' : 'small';
}
