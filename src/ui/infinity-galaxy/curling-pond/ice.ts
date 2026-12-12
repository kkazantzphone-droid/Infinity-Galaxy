export type Point = { x: number; y: number };
export type Stroke = { a: Point; b: Point };
export type Frame = Point & {
  speed: number;
  heading: number;
  spin: number;
  polish: number;
};
export type Lane = 0 | 1;
export type Throw = {
  lane: Lane;
  trail: Frame[];
  strokes: Stroke[];
  angle: number;
  power: number;
};
export type Ice = {
  lane: Lane;
  phase: 'ready' | 'gliding' | 'stopped' | 'lodge';
  angle: number;
  power: number;
  trail: Frame[];
  strokes: Stroke[];
  cursor: Point;
  kept: Throw[];
  previous: Frame[];
  selected: Lane;
  at: number;
};
export const tee: Point = { x: 49, y: 151 };
export const houses: readonly [Point, Point] = [
  { x: 327, y: 127 },
  { x: 339, y: 185 },
];
export const targets = 29;
export const defaultAngles = [-12, 14] as const;
export const defaultPower = 8.1;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
const radians = (deg: number) => (deg * Math.PI) / 180;
const spinOf = (lane: Lane) => (lane === 0 ? 1 : -1);
export function begin(lane: Lane = 0, kept: Throw[] = []): Ice {
  const angle = defaultAngles[lane];
  return {
    lane,
    phase: 'ready',
    angle,
    power: defaultPower,
    trail: [],
    strokes: [],
    cursor: { x: 161, y: lane === 0 ? 132 : 174 },
    kept,
    previous: [],
    selected: 0,
    at: 0,
  };
}
export function configure(s: Ice, angle: number, power: number): Ice {
  return s.phase === 'ready'
    ? { ...s, angle: clamp(angle, -32, 32), power: clamp(power, 6.2, 9.7) }
    : s;
}
export function position(s: Ice): Frame {
  return (
    s.trail.at(-1) ?? {
      ...tee,
      speed: s.power,
      heading: radians(s.angle),
      spin: 0,
      polish: 0,
    }
  );
}
export function brushPosition(p: Point): Point {
  return { x: clamp(p.x, 28, 420), y: clamp(p.y, 28, 242) };
}
export function polish(s: Ice, a: Point, b: Point): Ice {
  if (s.phase !== 'ready' && s.phase !== 'gliding') return s;
  const p = brushPosition(a),
    q = brushPosition(b);
  return { ...s, strokes: [...s.strokes, { a: p, b: q }], cursor: q };
}
export function sweepHere(s: Ice): Ice {
  const { x, y } = s.cursor;
  return { ...polish(s, { x: x - 39, y }, { x: x + 39, y }), cursor: { x, y } };
}
export function polishAt(p: Point, strokes: readonly Stroke[]): number {
  let best = 0;
  for (const { a, b } of strokes) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      len = dx * dx + dy * dy;
    const t = len
      ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / len, 0, 1)
      : 0;
    const radius = distance(p, { x: a.x + t * dx, y: a.y + t * dy });
    best = Math.max(best, clamp((25 - radius) / 10, 0, 1));
  }
  return best;
}
export function launch(s: Ice): Ice {
  return s.phase === 'ready'
    ? { ...s, phase: 'gliding', trail: [position(s)] }
    : s;
}
export function advance(s: Ice, steps: number): Ice {
  if (s.phase !== 'gliding') return s;
  let p = position(s);
  const trail = s.trail.slice();
  let stopped = false;
  for (let n = 0; n < steps && !stopped; n++) {
    const patch = polishAt(p, s.strokes);
    const drag = 0.146 * (1 - 0.65 * patch);
    const speed = Math.max(0, p.speed - drag);
    const heading =
      p.heading +
      spinOf(s.lane) *
        (0.0029 + 0.0045 * (1 - speed / 10)) *
        (1 - 0.78 * patch);
    const length = (p.speed + speed) / 2;
    const x = p.x + length * Math.cos(heading),
      y = p.y + length * Math.sin(heading);
    stopped = speed === 0 || x < 22 || x > 429 || y < 20 || y > 248;
    p = {
      x: clamp(x, 22, 429),
      y: clamp(y, 20, 248),
      heading,
      speed: stopped ? 0 : speed,
      spin: p.spin + spinOf(s.lane) * length * 1.14,
      polish: patch,
    };
    trail.push(p);
  }
  return { ...s, phase: stopped ? 'stopped' : 'gliding', trail };
}
export const inHouse = (s: Ice) =>
  s.phase === 'stopped' && distance(position(s), houses[s.lane]) <= targets;
export function retry(s: Ice): Ice {
  if (s.phase === 'lodge') return s;
  return {
    ...begin(s.lane, s.kept),
    angle: s.angle,
    power: s.power,
    previous: s.trail,
  };
}
export function keep(s: Ice): Ice {
  if (!inHouse(s)) return s;
  const kept = [
    ...s.kept,
    {
      lane: s.lane,
      trail: s.trail.slice(),
      strokes: s.strokes.slice(),
      angle: s.angle,
      power: s.power,
    },
  ];
  return s.lane === 0
    ? begin(1, kept)
    : {
        ...s,
        phase: 'lodge',
        kept,
        selected: 0,
        at: kept[0]?.trail.length ?? 0,
      };
}
export function inspect(s: Ice, lane: Lane, at?: number): Ice {
  const record = s.kept[lane];
  return s.phase === 'lodge' && record
    ? {
        ...s,
        selected: lane,
        at: clamp(at ?? record.trail.length, 1, record.trail.length),
      }
    : s;
}
