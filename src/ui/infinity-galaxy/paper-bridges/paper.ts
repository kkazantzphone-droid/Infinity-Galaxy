export type Scene = 0 | 1;
export type Rib = 0 | 1 | 2;
export type Folds = [number, number, number];
export type P = { x: number; y: number };
export const ribs: readonly Rib[] = [0, 1, 2],
  panel = 10,
  thickness = 2.2,
  top = 117;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
const rad = (a: number) => (a * Math.PI) / 180;
const span = [312, 329] as const;
export const left = (scene: Scene) => (450 - span[scene]) / 2;
export const length = (scene: Scene) => span[scene];
export const water = (scene: Scene) => top + (scene === 0 ? 48 : 53);
const load = [99, 142] as const;
export function section(folds: Folds) {
  let width = 0;
  const pts: P[] = [{ x: 0, y: 0 }];
  for (const a of folds) {
    const half = panel * Math.cos(rad(a)),
      deep = panel * Math.sin(rad(a));
    pts.push({ x: width + half, y: deep }, { x: width + 2 * half, y: 0 });
    width += 2 * half;
  }
  return pts.map((p) => ({ x: p.x - width / 2, y: p.y }));
}
export function stiffness(folds: Folds) {
  const mean =
    folds.reduce((sum, a) => sum + (panel * Math.sin(rad(a))) / 2, 0) / 3;
  const moment = folds.reduce((sum, a) => {
    const depth = panel * Math.sin(rad(a));
    return (
      sum +
      2 *
        panel *
        thickness *
        ((depth / 2 - mean) ** 2 +
          depth ** 2 / 12 +
          (thickness * Math.cos(rad(a))) ** 2 / 12)
    );
  }, 0);
  return moment / ((6 * panel * thickness ** 3) / 12);
}
// Deflection of a simply supported strip under a point load at a.
// Both distances run from the left bank (0) to the right bank (1).
export function bend(x: number, a: number) {
  if (x <= 0 || x >= 1 || a <= 0 || a >= 1) return 0;
  const b = 1 - a;
  return x <= a
    ? 8 * b * x * (1 - b * b - x * x)
    : 8 * a * (1 - x) * (1 - a * a - (1 - x) ** 2);
}
export const carts = [
  { width: 280, height: 175, back: 65, front: 165, bottom: 173, scale: 0.355 },
  { width: 262, height: 199, back: 71, front: 160, bottom: 197, scale: 0.355 },
] as const;
export function frame(scene: Scene, folds: Folds, progress: number) {
  const spec = carts[scene],
    l = span[scene],
    wheelbase = (spec.front - spec.back) * spec.scale;
  const rigid = stiffness(folds),
    force = load[scene] / rigid;
  const mid = clamp(progress, 0, 1) * (1 + wheelbase / l) - wheelbase / (2 * l);
  const offset = (gap: number) =>
    [mid - gap / (2 * l), mid + gap / (2 * l)] as const;
  const sag = (x: number, axles: readonly [number, number]) =>
    (force * (bend(x, axles[0]) + bend(x, axles[1]))) / 2;
  // Keep the distance between the two wheel contact points fixed on the changing deck.
  let lo = 0,
    hi = wheelbase;
  for (let i = 0; i < 15; i++) {
    const g = (lo + hi) / 2,
      ax = offset(g),
      dy = sag(ax[1], ax) - sag(ax[0], ax);
    if (Math.hypot(g, dy) > wheelbase) hi = g;
    else lo = g;
  }
  const axle = offset((lo + hi) / 2),
    at = (x: number) => sag(x, axle);
  const back = { x: left(scene) + l * axle[0], y: top + at(axle[0]) },
    front = { x: left(scene) + l * axle[1], y: top + at(axle[1]) };
  const edge = section(folds);
  let deepest = -Infinity,
    which = 0;
  for (let i = 0; i <= 60; i++) {
    const x = i / 60,
      d = at(x);
    if (d > deepest) {
      deepest = d;
      which = x;
    }
  }
  const groove = Math.max(...edge.map((p) => p.y));
  const clearance = water(scene) - (top + deepest + groove);
  return {
    axle,
    at,
    back,
    front,
    pitch: (Math.atan2(front.y - back.y, front.x - back.x) * 180) / Math.PI,
    clearance,
    which,
    edge,
    rigid,
  };
}
export type Crossing = {
  scene: Scene;
  folds: Folds;
  pattern: Scene;
  marks: number[];
};
export type Board = {
  scene: Scene;
  phase: 'shape' | 'rolling' | 'wet' | 'across' | 'garden';
  folds: Folds;
  active: Rib;
  pattern: Scene;
  progress: number;
  marks: number[];
  kept: Crossing[];
  selected: Scene;
  at: number;
};
export function begin(scene: Scene = 0, kept: Crossing[] = []): Board {
  return {
    scene,
    phase: 'shape',
    folds: [0, 0, 0],
    active: 1,
    pattern: scene,
    progress: 0,
    marks: [0],
    kept,
    selected: 0,
    at: 0,
  };
}
export function fold(s: Board, i: Rib, value: number): Board {
  if (s.phase !== 'shape') return s;
  const folds: Folds = [...s.folds];
  folds[i] = clamp(value, 0, 67);
  return { ...s, folds, active: i };
}
export function move(s: Board, to: number): Board {
  if (!['shape', 'rolling'].includes(s.phase)) return s;
  const dest = clamp(to, 0, 1),
    from = s.progress,
    steps = Math.max(1, Math.ceil(Math.abs(dest - from) * 40));
  const marks = s.marks.slice();
  let progress = from;
  for (let n = 1; n <= steps; n++) {
    progress = from + ((dest - from) * n) / steps;
    if (Math.abs(progress - (marks.at(-1) ?? 0)) > 0.00001)
      marks.push(progress);
    if (frame(s.scene, s.folds, progress).clearance <= 0)
      return { ...s, phase: 'wet', progress, marks };
  }
  return {
    ...s,
    phase: progress === 1 ? 'across' : progress === 0 ? 'shape' : 'rolling',
    progress,
    marks,
  };
}
export function lift(s: Board): Board {
  return s.phase === 'garden'
    ? s
    : { ...s, phase: 'shape', progress: 0, marks: [0] };
}
export function keep(s: Board): Board {
  if (s.phase !== 'across') return s;
  const kept = [
    ...s.kept,
    {
      scene: s.scene,
      folds: [...s.folds] as Folds,
      pattern: s.pattern,
      marks: s.marks.slice(),
    },
  ];
  return s.scene === 0
    ? begin(1, kept)
    : {
        ...s,
        phase: 'garden',
        kept,
        selected: 0,
        at: (kept[0]?.marks.length ?? 1) - 1,
      };
}
