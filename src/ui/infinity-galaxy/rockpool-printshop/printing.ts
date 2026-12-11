export type Ink = 'lagoon' | 'coral';
export type Motif = 'fish' | 'shell';
export type Phase = 'ink' | 'place' | 'proof' | 'line';
export interface Strip {
  left: number;
  right: number;
  ink: Ink;
}
export interface Point {
  x: number;
  y: number;
}
export interface Impression {
  motif: Motif;
  strips: Strip[];
  center: Point;
}
export interface PrintState extends Impression {
  phase: Phase;
  colour: Ink;
  roller: number;
  kept: Impression[];
}
export const halfWidth = 90;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));
export const shades = { lagoon: '#11647a', coral: '#b84542' };
const initial = (motif: Motif, kept: Impression[]): PrintState => ({
  phase: 'ink',
  motif,
  kept,
  strips: [],
  colour: motif === 'fish' ? 'lagoon' : 'coral',
  roller: -112,
  center: motif === 'fish' ? { x: 211, y: 212 } : { x: 394, y: 232 },
});
export const blank = () => initial('fish', []);
export function roll(state: PrintState, target: number): PrintState {
  if (state.phase !== 'ink' || !Number.isFinite(target)) return state;
  const roller = clamp(target, -112, 112);
  if (roller === state.roller) return state;
  const left = Math.max(-halfWidth, Math.min(roller, state.roller) - 9);
  const right = Math.min(halfWidth, Math.max(roller, state.roller) + 9);
  if (right <= left) return { ...state, roller };
  const strips: Strip[] = [];
  for (const old of state.strips) {
    if (old.left < left)
      strips.push({ ...old, right: Math.min(old.right, left) });
    if (old.right > right)
      strips.push({ ...old, left: Math.max(old.left, right) });
  }
  strips.push({ left, right, ink: state.colour });
  strips.sort((a, b) => a.left - b.left);
  const merged: Strip[] = [];
  for (const band of strips) {
    const last = merged.at(-1);
    if (last && last.right === band.left && last.ink === band.ink)
      last.right = band.right;
    else merged.push(band);
  }
  return { ...state, roller, strips: merged };
}
export function place(state: PrintState, point: Point): PrintState {
  if (
    state.phase !== 'place' ||
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y)
  )
    return state;
  return {
    ...state,
    center: { x: clamp(point.x, 142, 458), y: clamp(point.y, 146, 283) },
  };
}
export const inkWidth = (strips: readonly Strip[]) =>
  strips.reduce((width, s) => width + s.right - s.left, 0);
export const readyToHang = (s: PrintState) =>
  s.phase === 'proof' && inkWidth(s.strips) >= 42;
export function keep(state: PrintState): PrintState {
  if (!readyToHang(state)) return state;
  const kept = [
    ...state.kept,
    {
      motif: state.motif,
      center: { ...state.center },
      strips: state.strips.map((band) => ({ ...band })),
    },
  ];
  return kept.length === 2
    ? { ...state, kept, phase: 'line' }
    : initial('shell', kept);
}
