export type Project = 'garden' | 'harbour';
export type Direction = 1 | -1;
export type Phase = 'ready' | 'running' | 'caught' | 'end';
export type Point = { x: number; y: number };
export type BodyPoint = { x: number; y: number; z: number };
export type Setup = {
  project: Project;
  progress: number;
  direction: Direction;
  stop: number;
  angle: number;
  ink: 'coral' | 'blue';
  phase: Phase;
  goal: number;
};
export const count = 4,
  height = 60,
  halfWidth = 58,
  halfDepth = 3,
  gripX = 64;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));
export const make = (project: Project): Setup => ({
  project,
  progress: 0,
  direction: 1,
  stop: 1,
  angle: 0.35,
  ink: project === 'garden' ? 'coral' : 'blue',
  phase: 'ready',
  goal: 1.35,
});
export const sign = (j: number) => (j % 2 ? -1 : 1);
export const axle = (j: number) => ({
  y: 106 + height * j,
  z: sign(j) * halfDepth,
});
export const part = (progress: number, j: number) => clamp(progress - j, 0, 1);
export const projectPoint = ({ x, y, z }: BodyPoint): Point => ({
  x: 315 + x + 0.78 * z,
  y: y - 0.15 * z,
});
// Both full turns close the same pair of surfaces, with the rim of the next slab
// taking the load from the alternating single or paired tape at the far end.
export function material(
  j: number,
  fraction: number,
  x: number,
  u: number,
  face = 0,
): BodyPoint {
  const hinge = axle(j),
    s = sign(j),
    a = fraction * Math.PI,
    dy = -height * (1 - u),
    dz = s * halfDepth + face;
  return {
    x,
    y: hinge.y + dy * Math.cos(a) + s * dz * Math.sin(a),
    z: hinge.z - s * dy * Math.sin(a) + dz * Math.cos(a),
  };
}
// Ease only the free inner lip. The opposite edge stays full length to carry the ribbon.
export function wood(j: number, t: number, x: number, u: number, face: number) {
  const trim = (0.65 * (1 - (sign(j) * face) / halfDepth)) / 2;
  return material(j, t, x, u + ((1 - u) * trim) / height, face);
}
export const draw = (j: number, t: number, x: number, u: number, face = 0) =>
  projectPoint(material(j, t, x, u, face));
export const knob = (j: number, t: number) => draw(j, t, gripX, 0);
export function handTurn(j: number, p: Point) {
  const hinge = axle(j),
    z = (p.x - 315 - gripX) / 0.78,
    y = p.y + 0.15 * z - hinge.y,
    sideZ = sign(j) * (z - hinge.z);
  const a = Math.atan2(
    halfDepth * y + height * sideZ,
    -height * y + halfDepth * sideZ,
  );
  return a < -0.5 * Math.PI ? 1 : clamp(a / Math.PI, 0, 1);
}
export function active(g: Pick<Setup, 'progress' | 'direction'>) {
  return clamp(
    g.direction === 1
      ? Math.floor(g.progress + 1e-8)
      : Math.ceil(g.progress - 1e-8) - 1,
    0,
    count - 1,
  );
}
export const endOf = (dir: Direction) => (dir === 1 ? count : 0);
export function begin(g: Setup, from = g.progress): Setup {
  const mark = g.stop + g.angle,
    goal = (mark - g.progress) * g.direction > 1e-6 ? mark : endOf(g.direction);
  const crossed = (from - goal) * g.direction >= -1e-7;
  return {
    ...g,
    goal,
    progress: crossed ? goal : from,
    phase: crossed
      ? goal === 0 || goal === count
        ? 'end'
        : 'caught'
      : 'running',
  };
}
export function advance(g: Setup, distance: number): Setup {
  if (g.phase !== 'running') return g;
  const delta = Math.min(Math.max(0, distance), Math.abs(g.goal - g.progress)),
    p = g.progress + g.direction * delta;
  if (Math.abs(p - g.goal) < 1e-6)
    return {
      ...g,
      progress: g.goal,
      phase: g.goal === 0 || g.goal === count ? 'end' : 'caught',
    };
  return { ...g, progress: p };
}
export function reverse(g: Setup): Setup {
  const direction: Direction = g.direction === 1 ? -1 : 1;
  if (g.progress === 0 || g.progress === count)
    return { ...g, direction, progress: endOf(g.direction), phase: 'ready' };
  return { ...g, direction, phase: 'caught' };
}
export const pictures = ['rabbit', 'flower', 'whale', 'boat'] as const;
export type Picture = (typeof pictures)[number];
const gardenFront: Picture[] = ['rabbit', 'flower', 'rabbit', 'flower'],
  gardenBack: Picture[] = ['flower', 'rabbit', 'flower', 'rabbit'];
const harbourFront: Picture[] = ['whale', 'boat', 'whale', 'boat'],
  harbourBack: Picture[] = ['boat', 'whale', 'boat', 'whale'];
export function picture(project: Project, j: number, back: boolean): Picture {
  const a =
    project === 'garden'
      ? back
        ? gardenBack
        : gardenFront
      : back
        ? harbourBack
        : harbourFront;
  return a[j] ?? a[0] ?? 'rabbit';
}
export const path = (p: Point[]) =>
  'M' + p.map((v) => v.x + ' ' + v.y).join('L') + 'Z';
