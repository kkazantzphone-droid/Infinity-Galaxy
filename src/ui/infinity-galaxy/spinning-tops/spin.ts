export type Bed = 'daisy' | 'lantern';
export type Point = { x: number; y: number };
export type Setup = Point & { bead: number; pull: number };
export type Frame = Point & { rotation: number; tilt: number; speed: number };
export type Run = {
  bed: Bed;
  setup: Setup;
  frames: Frame[];
  visits: number[];
  strong: boolean;
  won: boolean;
};
export const lastFrame = 72;
export const wreath = { x: 355, y: 212, r: 37 };
export const lanterns = [
  { x: 336, y: 252 },
  { x: 375, y: 225 },
] as const;
export const initial = (bed: Bed): Setup => ({
  ...(bed === 'daisy' ? { x: 350, y: 214 } : { x: 299, y: 259 }),
  bead: 0.5,
  pull: 0.1,
});
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export function position(s: Setup): Setup {
  return {
    x: clamp(s.x, 245, 399),
    y: clamp(s.y, 170, 286),
    bead: clamp(s.bead, 0, 1),
    pull: clamp(s.pull, 0, 1),
  };
}
export const near = (a: Point, b: Point, r: number) =>
  Math.hypot(a.x - b.x, a.y - b.y) <= r;
export function spin(bed: Bed, input: Setup): Run {
  const setup = position(input),
    { bead, pull } = setup;
  // The cord gives angular impulse. A weight farther from the axis raises
  // the top's rotational inertia. Dry friction slows the spin to rest.
  const omega = (1.1 + 15 * pull) / (1 + 0.32 * bead ** 2);
  const duration = omega / 3.4,
    dt = duration / lastFrame;
  let x = setup.x,
    y = setup.y,
    rotation = 0,
    precession = 0;
  const frames: Frame[] = [],
    visits: number[] = [];
  for (let i = 0; i <= lastFrame; i++) {
    const fraction = 1 - i / lastFrame,
      speed = omega * fraction;
    // The displaced weight leans the shaft. Its contact point rolls along
    // the changing direction of lean while the top precesses.
    const lean = 0.025 + 0.43 * bead * bead + 0.15 * (1 - fraction);
    const tilt = ((Math.atan(lean) * 180) / Math.PI) * Math.cos(precession);
    frames.push({ x, y, rotation: (rotation * 180) / Math.PI, tilt, speed });
    if (
      bed === 'lantern' &&
      visits.length < 2 &&
      near({ x, y }, lanterns[visits.length] ?? lanterns[1], 19)
    )
      visits.push(i);
    const nextSpeed = omega * Math.max(0, fraction - 1 / lastFrame);
    const speedMid = (speed + nextSpeed) / 2;
    const advance = (2 + 74 * bead ** 2) * Math.sqrt(speedMid / omega) * dt;
    const turn = (0.28 + 0.28 * bead + 1.35 / (speedMid + 2)) * dt;
    x += advance * Math.cos(precession + turn / 2);
    y -= advance * 0.76 * Math.sin(precession + turn / 2);
    precession += turn;
    rotation += speedMid * dt;
  }
  const last = frames[lastFrame] ?? frames[0];
  const strong = !!last && last.rotation >= 720;
  const won =
    strong &&
    (bed === 'daisy'
      ? frames.every((f) => near(f, wreath, wreath.r))
      : visits.length === 2);
  return { bed, setup, frames, visits, strong, won };
}
export function line(frames: Frame[], index = lastFrame) {
  return frames
    .slice(0, index + 1)
    .map((f, i) => (i ? 'L' : 'M') + f.x.toFixed(2) + ' ' + f.y.toFixed(2))
    .join(' ');
}
export type State = {
  phase: 'work' | 'spin' | 'rest' | 'ready' | 'fair';
  bed: Bed;
  setups: Record<Bed, Setup>;
  earned: Partial<Record<Bed, Run>>;
  order: Bed[];
  run: Run | null;
  frame: number;
};
export const opening: State = {
  phase: 'work',
  bed: 'daisy',
  setups: { daisy: initial('daisy'), lantern: initial('lantern') },
  earned: {},
  order: [],
  run: null,
  frame: 0,
};
export type Action =
  | { type: 'setup'; setup: Setup }
  | { type: 'bed'; bed: Bed }
  | { type: 'advance'; by: number }
  | { type: 'launch' | 'rewrap' | 'keep' | 'show' | 'replay' };
export function play(s: State, a: Action): State {
  if (a.type === 'replay') return opening;
  if (a.type === 'show')
    return s.phase === 'ready' ? { ...s, phase: 'fair' } : s;
  if (a.type === 'advance') {
    if (s.phase !== 'spin') return s;
    const frame = clamp(s.frame + a.by, 0, lastFrame);
    return { ...s, frame, phase: frame === lastFrame ? 'rest' : 'spin' };
  }
  if (a.type === 'rewrap')
    return s.phase === 'rest'
      ? {
          ...s,
          phase: 'work',
          frame: 0,
          run: null,
          setups: { ...s.setups, [s.bed]: { ...s.setups[s.bed], pull: 0.1 } },
        }
      : s;
  if (a.type === 'keep') {
    if (s.phase !== 'rest' || !s.run?.won) return s;
    const order = [...s.order, s.bed],
      earned = { ...s.earned, [s.bed]: s.run };
    const bed = s.bed === 'daisy' ? 'lantern' : 'daisy';
    return {
      ...s,
      earned,
      order,
      bed,
      phase: order.length === 2 ? 'ready' : 'work',
      run: null,
      frame: 0,
    };
  }
  if (s.phase !== 'work') return s;
  if (a.type === 'bed') return s.earned[a.bed] ? s : { ...s, bed: a.bed };
  if (a.type === 'setup')
    return { ...s, setups: { ...s.setups, [s.bed]: position(a.setup) } };
  if (a.type === 'launch')
    return { ...s, run: spin(s.bed, s.setups[s.bed]), phase: 'spin', frame: 0 };
  return s;
}
