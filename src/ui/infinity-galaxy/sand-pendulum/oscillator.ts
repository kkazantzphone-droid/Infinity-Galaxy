export const clamps = ['loop', 'bow', 'braid'] as const,
  nudges = ['left', 'still', 'right'] as const;
export type Clamp = (typeof clamps)[number];
export type Nudge = (typeof nudges)[number];
export type Point = { x: number; y: number };
export const ratios: Record<Clamp, readonly [number, number]> = {
  loop: [1, 1],
  bow: [2, 1],
  braid: [3, 2],
};
export const pushes: Record<Nudge, number> = { left: -54, still: 0, right: 54 };
export const presets = {
  left: { x: -44, y: 47 },
  centre: { x: 0, y: 49 },
  right: { x: 44, y: 47 },
} as const;
export const origin = { x: 367, y: 252 },
  roof = { x: 367, y: 47 },
  longLength = 800,
  samples = 240;
export type Setup = { clamp: Clamp; nudge: Nudge; pull: Point };
export const cycle = (c: Clamp) => samples * ratios[c][1];
export function shortLength(c: Clamp) {
  const [p, q] = ratios[c];
  return longLength * (q / p) ** 2;
}
export function limit(p: Point) {
  return {
    x: Math.min(75, Math.max(-75, p.x)),
    y: Math.min(57, Math.max(-57, p.y)),
  };
}
export function position(s: Setup, tick: number): Point {
  const [p, q] = ratios[s.clamp],
    a = (Math.PI * 2 * tick) / cycle(s.clamp);
  return {
    x: s.pull.x * Math.cos(p * a) + pushes[s.nudge] * Math.sin(p * a),
    y: s.pull.y * Math.cos(q * a),
  };
}
// The Y suspension can swing as a whole along the tile's depth. Across
// the tile only the lower cord swings. Project both taut lengths from 3D.
export function suspension(s: Setup, tick: number) {
  const sand = position(s, tick),
    short = shortLength(s.clamp),
    upper = longLength - short;
  const verticalLeg = Math.sqrt(short ** 2 - sand.x ** 2),
    span = upper + verticalLeg;
  const depthSin = sand.y / span,
    depthCos = Math.sqrt(1 - depthSin ** 2);
  const project = (x: number, y: number, z: number) => ({
    x: roof.x + x,
    y: roof.y + 0.174 * z + 0.93 * y,
  });
  const knot3 = { x: 0, y: upper * depthSin, z: upper * depthCos },
    eye3 = { x: sand.x, y: sand.y, z: span * depthCos };
  return {
    knot3,
    eye3,
    knot: project(0, knot3.y, knot3.z),
    eye: project(eye3.x, eye3.y, eye3.z),
    landing: { x: origin.x + sand.x, y: origin.y + 0.93 * sand.y },
  };
}
export type Run = readonly [number, number];
export type Tile = Setup & { runs: readonly Run[] };
export function trail(tile: Tile) {
  const chunks: string[] = [];
  for (const [a, b] of tile.runs)
    for (let tick = a; tick <= b; tick++) {
      const p = position(tile, tick);
      chunks.push(
        (tick === a ? 'M' : 'L') +
          p.x.toFixed(2) +
          ' ' +
          (0.93 * p.y).toFixed(2),
      );
    }
  return chunks.join(' ');
}
// Require a visible bend on one continuous stroke. Disconnected specks or
// a single straight line cannot stand in for a drawn loop.
export function hasBend(tile: Tile) {
  return tile.runs.some(([a, b]) => {
    if (b - a < 12) return false;
    const first = position(tile, a);
    let far = first,
      span = 0;
    for (let i = a + 1; i <= b; i++) {
      const p = position(tile, i),
        d = Math.hypot(p.x - first.x, p.y - first.y);
      if (d > span) {
        span = d;
        far = p;
      }
    }
    if (span < 25) return false;
    for (let i = a + 1; i < b; i++) {
      const p = position(tile, i);
      if (
        Math.abs(
          (p.x - first.x) * (far.y - first.y) -
            (p.y - first.y) * (far.x - first.x),
        ) >
        8 * span
      )
        return true;
    }
    return false;
  });
}
export type Result =
  | 'pull'
  | 'prepared'
  | 'swing'
  | 'manual'
  | 'closed'
  | 'caught'
  | 'dry'
  | 'straight'
  | 'different'
  | 'next'
  | 'ready'
  | 'walk';
export type State = Tile & {
  phase: 'setup' | 'swing' | 'caught' | 'ready' | 'walk';
  tick: number;
  open: boolean;
  tiles: readonly Tile[];
  result: Result;
};
export const opening: State = {
  phase: 'setup',
  tick: 0,
  pull: { x: -26, y: 36 },
  nudge: 'right',
  clamp: 'bow',
  open: true,
  runs: [],
  tiles: [],
  result: 'pull',
};
export type Action =
  | { type: 'clamp'; id: Clamp }
  | { type: 'nudge'; id: Nudge }
  | { type: 'pull'; at: Point }
  | { type: 'advance'; by: number }
  | {
      type:
        'spout' | 'release' | 'catch' | 'reset' | 'keep' | 'walk' | 'replay';
    };
const caughtResult = (s: Tile) =>
  !s.runs.length ? 'dry' : hasBend(s) ? 'caught' : 'straight';
export function swing(s: State, a: Action): State {
  if (a.type === 'replay') return opening;
  if (a.type === 'walk')
    return s.phase === 'ready' ? { ...s, phase: 'walk', result: 'walk' } : s;
  if (s.phase === 'ready' || s.phase === 'walk') return s;
  if (a.type === 'reset')
    return { ...s, phase: 'setup', tick: 0, runs: [], result: 'pull' };
  if (a.type === 'spout')
    return {
      ...s,
      open: !s.open,
      result: s.open
        ? 'closed'
        : s.phase === 'swing'
          ? 'swing'
          : s.phase === 'caught'
            ? caughtResult(s)
            : 'prepared',
    };
  if (a.type === 'advance') {
    if (s.phase !== 'swing' || !Number.isFinite(a.by) || a.by < 1) return s;
    const tick = Math.min(cycle(s.clamp), s.tick + Math.floor(a.by)),
      runs = [...s.runs];
    if (s.open) {
      const last = runs.at(-1);
      if (last && last[1] === s.tick) runs[runs.length - 1] = [last[0], tick];
      else runs.push([s.tick, tick]);
    }
    return tick === cycle(s.clamp)
      ? {
          ...s,
          tick,
          runs,
          phase: 'caught',
          result: caughtResult({ ...s, runs }),
        }
      : { ...s, tick, runs };
  }
  if (a.type === 'catch')
    return s.phase === 'swing'
      ? { ...s, phase: 'caught', result: caughtResult(s) }
      : s;
  if (a.type === 'release') {
    if (s.phase === 'swing') return s;
    const restart = s.tick === cycle(s.clamp);
    return {
      ...s,
      phase: 'swing',
      tick: restart ? 0 : s.tick,
      runs: restart ? [] : s.runs,
      result: s.open ? 'swing' : 'closed',
    };
  }
  if (a.type === 'keep') {
    if (s.phase !== 'caught') return s;
    const check = caughtResult(s);
    if (check !== 'caught') return { ...s, result: check };
    if (s.tiles.some((t) => t.clamp === s.clamp))
      return { ...s, result: 'different' };
    const tiles = [
      ...s.tiles,
      { clamp: s.clamp, nudge: s.nudge, pull: s.pull, runs: s.runs },
    ];
    return tiles.length === 2
      ? { ...s, tiles, phase: 'ready', result: 'ready' }
      : {
          ...opening,
          tiles,
          clamp: clamps[(clamps.indexOf(s.clamp) + 1) % 3] ?? 'bow',
          result: 'next',
        };
  }
  if (s.phase !== 'setup') return s;
  if (a.type === 'clamp') return { ...s, clamp: a.id, result: 'prepared' };
  if (a.type === 'nudge') return { ...s, nudge: a.id, result: 'prepared' };
  return a.type === 'pull'
    ? { ...s, pull: limit(a.at), result: 'prepared' }
    : s;
}
