export type Rider = 'rabbit' | 'hedgehog';
export type Shape = 'flower' | 'leaf';
export type Seal = { at: number; shape: Shape };
export type Repair = { patches: Seal[]; pressure: number };
export const riders = ['rabbit', 'hedgehog'] as const;
export type Point = { x: number; y: number };
export const centre = { x: 305, y: 151 },
  waterline = 210;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const norm = (a: number) => ((a % 360) + 360) % 360;
export const arc = (a: number, b: number) => Math.abs(norm(a - b + 180) - 180);
export const radius = (pressure: number) => 78 + clamp(pressure, 0, 100) * 0.14;
export const holes = (rider: Rider): readonly number[] =>
  rider === 'rabbit' ? [-60] : [-50, 26];
export const patched = (angle: number, patches: Seal[]) =>
  patches.some((p) => arc(angle, p.at) <= (p.shape === 'flower' ? 19 : 12));
export function point(angle: number, r: number, origin: Point = centre): Point {
  const a = (angle * Math.PI) / 180;
  return { x: origin.x + Math.cos(a) * r, y: origin.y + Math.sin(a) * r };
}
export function localAngle(p: Point) {
  return (Math.atan2(p.y - centre.y, p.x - centre.x) * 180) / Math.PI;
}
export const fullCircle = (1 << 24) - 1;
export function submerged(a: number, pressure: number) {
  return point(a, radius(pressure)).y >= waterline + 2;
}
export function jets(
  rider: Rider,
  patches: Seal[],
  rotation: number,
  pressure: number,
) {
  if (pressure < 8) return [];
  return holes(rider)
    .filter((h) => !patched(h, patches) && submerged(h + rotation, pressure))
    .map((at) => ({ at, source: point(at + rotation, radius(pressure)) }));
}
export function sweep(
  mask: number,
  from: number,
  turn: number,
  pressure: number,
) {
  if (pressure < 25) return mask;
  const steps = Math.max(1, Math.ceil(Math.abs(turn) / 6));
  let tested = mask;
  for (let j = 0; j <= steps; j++) {
    const a = from + (turn * j) / steps;
    for (let i = 0; i < 24; i++)
      if (submerged(i * 15 + a, pressure)) tested |= 1 << i;
  }
  return tested;
}
type Stage = 'bath' | 'bench' | 'ready' | 'picnic';
type Note =
  | 'start'
  | 'inflate'
  | 'turn'
  | 'bubbles'
  | 'chalked'
  | 'find'
  | 'wet'
  | 'dry'
  | 'slipped'
  | 'stuck'
  | 'test'
  | 'scan'
  | 'leaks'
  | 'fixed'
  | 'finish';
export type State = {
  who: Rider;
  stage: Stage;
  rotation: number;
  pressure: number;
  mark: number | null;
  patches: Seal[];
  shape: Shape;
  dry: boolean;
  testing: boolean;
  mask: number;
  note: Note;
  kept: Partial<Record<Rider, Repair>>;
  riding: Rider | null;
  positions: Record<Rider, number>;
};
export const start = (who: Rider = 'rabbit'): State => ({
  who,
  stage: 'bath',
  rotation: 0,
  pressure: 32,
  mark: null,
  patches: [],
  shape: 'flower',
  dry: false,
  testing: false,
  mask: 0,
  note: 'start',
  kept: {},
  riding: null,
  positions: { rabbit: 0, hedgehog: 0 },
});
type Action =
  | { type: 'turn'; by: number }
  | { type: 'pump'; by: number }
  | { type: 'time'; dt: number }
  | { type: 'chalk' | 'patch'; at?: number }
  | { type: 'shape'; shape: Shape }
  | { type: 'ride'; rider: Rider }
  | { type: 'travel'; by: number }
  | { type: 'recover'; state: State }
  | {
      type:
        | 'lift'
        | 'dry'
        | 'bath'
        | 'inspect'
        | 'undo'
        | 'next'
        | 'show'
        | 'replay';
    };
export function mend(s: State, a: Action): State {
  if (a.type === 'recover') return a.state;
  if (a.type === 'replay') return start();
  if (a.type === 'ride' && s.stage === 'picnic')
    return {
      ...s,
      riding: a.rider,
      positions: { ...s.positions, [a.rider]: 0 },
    };
  if (a.type === 'travel' && s.stage === 'picnic' && s.riding) {
    const v = clamp(s.positions[s.riding] + a.by, 0, 1);
    return {
      ...s,
      positions: { ...s.positions, [s.riding]: v },
      riding: v >= 1 ? null : s.riding,
    };
  }
  if (a.type === 'next' && s.stage === 'ready' && s.who === 'rabbit')
    return { ...start('hedgehog'), kept: s.kept };
  if (
    a.type === 'show' &&
    s.stage === 'ready' &&
    s.kept.rabbit &&
    s.kept.hedgehog
  )
    return { ...s, stage: 'picnic', note: 'finish' };
  if (s.stage === 'ready' || s.stage === 'picnic') return s;
  const bath = s.stage === 'bath',
    leaks = holes(s.who).filter((h) => !patched(h, s.patches));
  switch (a.type) {
    case 'pump': {
      if (!bath) return s;
      const pressure = clamp(s.pressure + Math.max(0, a.by), 0, 100);
      return {
        ...s,
        pressure,
        mask: s.testing ? sweep(s.mask, s.rotation, 0, pressure) : 0,
        note: jets(s.who, s.patches, s.rotation, pressure).length
          ? 'bubbles'
          : 'turn',
      };
    }
    case 'turn': {
      const rotation = norm(s.rotation + a.by);
      return {
        ...s,
        rotation,
        mask:
          bath && s.testing
            ? sweep(s.mask, s.rotation, a.by, s.pressure)
            : s.mask,
        note: bath
          ? jets(s.who, s.patches, rotation, s.pressure).length
            ? 'bubbles'
            : s.pressure < 8
              ? 'inflate'
              : s.testing
                ? 'scan'
                : 'turn'
          : s.note,
      };
    }
    case 'time': {
      if (!bath || leaks.length === 0 || s.pressure <= 0) return s;
      const pressure = Math.max(0, s.pressure - leaks.length * 0.22 * a.dt);
      return { ...s, pressure };
    }
    case 'chalk': {
      if (!bath) return s;
      const at = a.at ?? jets(s.who, s.patches, s.rotation, s.pressure)[0]?.at;
      return at === undefined
        ? { ...s, note: s.pressure < 8 ? 'inflate' : 'find' }
        : { ...s, mark: norm(at), note: 'chalked' };
    }
    case 'lift':
      return bath
        ? s.mark === null
          ? { ...s, note: 'find' }
          : { ...s, stage: 'bench', dry: false, note: 'wet' }
        : s;
    case 'dry':
      return bath ? s : { ...s, dry: true, note: 'dry' };
    case 'shape':
      return { ...s, shape: a.shape };
    case 'patch': {
      if (bath) return s;
      const at = a.at ?? s.mark;
      if (at === null) return s;
      if (!s.dry) return { ...s, note: 'slipped' };
      if (s.patches.some((p) => p.shape === s.shape && arc(at, p.at) < 1))
        return { ...s, note: 'stuck' };
      return {
        ...s,
        patches: [...s.patches, { at: norm(at), shape: s.shape }],
        note: 'stuck',
        mask: 0,
      };
    }
    case 'undo':
      return bath || !s.patches.length
        ? s
        : {
            ...s,
            patches: s.patches.slice(0, -1),
            note: s.dry ? 'dry' : 'wet',
            mask: 0,
          };
    case 'bath':
      return bath
        ? s
        : {
            ...s,
            stage: 'bath',
            dry: false,
            mark: null,
            testing: true,
            mask: sweep(0, s.rotation, 0, s.pressure),
            note: 'test',
          };
    case 'inspect': {
      if (!bath) return s;
      if (s.pressure < 25) return { ...s, note: 'inflate' };
      if (leaks.length)
        return {
          ...s,
          note: jets(s.who, s.patches, s.rotation, s.pressure).length
            ? 'leaks'
            : 'find',
        };
      if (s.mask !== fullCircle) return { ...s, note: 'scan' };
      return {
        ...s,
        stage: 'ready',
        note: 'fixed',
        kept: {
          ...s.kept,
          [s.who]: {
            patches: s.patches.map((p) => ({ ...p })),
            pressure: s.pressure,
          },
        },
      };
    }
    default:
      return s;
  }
}
