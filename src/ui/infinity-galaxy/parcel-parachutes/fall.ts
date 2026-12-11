export type Meadow = 'daisies' | 'bluebells';
export type Cloth = 'coral' | 'teal';
export type Frame = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fill: number;
  time: number;
};
export type Flight = {
  cloth: Cloth;
  start: number;
  opened: number | null;
  frames: Frame[];
};
export type Result = 'moss' | 'drift' | 'delivered';
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const ground = 286,
  releaseHeight = 53,
  dt = 1 / 60;
export const meadows = ['daisies', 'bluebells'] as const;
export const landing = (m: Meadow) =>
  m === 'daisies'
    ? { x: 438, r: 43, wind: 31, mass: 1 }
    : { x: 179, r: 43, wind: -36, mass: 1.28 };
export const initialFrame = (x: number): Frame => ({
  x,
  y: releaseHeight,
  vx: 0,
  vy: 0,
  fill: 0,
  time: 0,
});
export function fall(
  f: Frame,
  who: Meadow,
  cloth: Cloth,
  opened: boolean,
): Frame {
  if (f.y >= ground) return f;
  const site = landing(who),
    area = cloth === 'teal' ? 1.48 : 1;
  // The cloth inflates gradually. Drag opposes the parcel's velocity relative
  // to the air, slowing the fall and carrying the parcel toward the wind speed.
  const fill = opened ? Math.min(1, f.fill + dt * 1.72) : 0;
  const wind = site.wind * (1 + 0.09 * Math.sin(f.y / 80)),
    relative = f.vx - wind;
  const speed = Math.hypot(relative, f.vy),
    drag = (0.00065 + 0.052 * area * fill * fill) / site.mass;
  const vx = f.vx - drag * relative * speed * dt,
    vy = f.vy + (151 - drag * f.vy * speed) * dt;
  const dy = vy * dt,
    portion = dy > 0 ? Math.min(1, (ground - f.y) / dy) : 1;
  return {
    x: clamp(f.x + vx * dt * portion, 33, 587),
    y: Math.min(ground, f.y + dy),
    vx: f.vx + (vx - f.vx) * portion,
    vy: f.vy + (vy - f.vy) * portion,
    fill: f.fill + (fill - f.fill) * portion,
    time: f.time + dt * portion,
  };
}
export function outcome(f: Frame, who: Meadow): Result {
  if (f.vy > 76 || f.fill < 0.78) return 'moss';
  const target = landing(who);
  return Math.abs(f.x - target.x) <= target.r ? 'delivered' : 'drift';
}
export const last = (flight: Flight) =>
  flight.frames.at(-1) ?? initialFrame(flight.start);
export function advance(flight: Flight, who: Meadow, count: number): Flight {
  let f = last(flight);
  const frames: Frame[] = [];
  for (let i = 0; i < count && f.y < ground; i++) {
    f = fall(f, who, flight.cloth, flight.opened !== null);
    frames.push(f);
  }
  return frames.length
    ? { ...flight, frames: [...flight.frames, ...frames] }
    : flight;
}
export function dropped(x: number, cloth: Cloth): Flight {
  return { start: x, cloth, opened: null, frames: [initialFrame(x)] };
}
type Phase = 'setup' | 'fall' | 'landed' | 'picnic';
export type Story = {
  who: Meadow;
  phase: Phase;
  x: number;
  cloth: Cloth;
  flight: Flight;
  auto: boolean;
  result: Result | null;
  kept: Partial<Record<Meadow, Flight>>;
  replaying: Meadow | null;
  cursors: Record<Meadow, number>;
};
export const start = (who: Meadow = 'daisies'): Story => ({
  who,
  phase: 'setup',
  x: 310,
  cloth: 'coral',
  flight: dropped(310, 'coral'),
  auto: false,
  result: null,
  kept: {},
  replaying: null,
  cursors: { daisies: 0, bluebells: 0 },
});
type Action =
  | { type: 'place'; x: number }
  | { type: 'cloth'; cloth: Cloth }
  | { type: 'step'; count: number }
  | { type: 'play'; who: Meadow }
  | { type: 'auto'; on: boolean }
  | { type: 'release' | 'open' | 'again' | 'next' | 'show' | 'replay' };
export function fly(s: Story, a: Action): Story {
  if (a.type === 'replay') return start();
  if (a.type === 'auto')
    return s.phase === 'fall' || s.replaying ? { ...s, auto: a.on } : s;
  if (a.type === 'play' && s.phase === 'picnic' && s.kept[a.who])
    return {
      ...s,
      replaying: a.who,
      cursors: { ...s.cursors, [a.who]: 0 },
      auto: false,
    };
  if (a.type === 'step' && s.replaying && s.phase === 'picnic') {
    const history = s.kept[s.replaying];
    if (!history) return s;
    const n = Math.min(
      history.frames.length - 1,
      s.cursors[s.replaying] + a.count,
    );
    return {
      ...s,
      cursors: { ...s.cursors, [s.replaying]: n },
      replaying: n === history.frames.length - 1 ? null : s.replaying,
      auto: n === history.frames.length - 1 ? false : s.auto,
    };
  }
  if (s.phase === 'setup') {
    if (a.type === 'place') return { ...s, x: clamp(a.x, 73, 547) };
    if (a.type === 'cloth') return { ...s, cloth: a.cloth };
    if (a.type === 'release')
      return {
        ...s,
        phase: 'fall',
        auto: false,
        flight: advance(dropped(s.x, s.cloth), s.who, 25),
      };
  }
  if (s.phase === 'fall') {
    if (a.type === 'open' && s.flight.opened === null)
      return { ...s, flight: { ...s.flight, opened: last(s.flight).y } };
    if (a.type === 'step') {
      const flight = advance(s.flight, s.who, a.count),
        f = last(flight);
      if (f.y < ground) return { ...s, flight };
      const result = outcome(f, s.who);
      return {
        ...s,
        phase: 'landed',
        flight,
        result,
        auto: false,
        kept: result === 'delivered' ? { ...s.kept, [s.who]: flight } : s.kept,
      };
    }
  }
  if (s.phase === 'landed') {
    if (a.type === 'again')
      return {
        ...s,
        phase: 'setup',
        result: null,
        auto: false,
        flight: dropped(s.x, s.cloth),
      };
    if (a.type === 'next' && s.who === 'daisies' && s.result === 'delivered')
      return { ...start('bluebells'), kept: s.kept };
    if (
      a.type === 'show' &&
      s.kept.daisies &&
      s.kept.bluebells &&
      s.result === 'delivered'
    )
      return {
        ...s,
        phase: 'picnic',
        auto: false,
        cursors: { daisies: 0, bluebells: 0 },
        replaying: null,
      };
  }
  return s;
}
