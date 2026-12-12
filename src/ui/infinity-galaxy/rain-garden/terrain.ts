export const columns = 5;
export const spring = 2;
export function heightAt(land: readonly number[], cell: number) {
  const h = land[cell];
  if (h === undefined) throw new RangeError('Outside the rain garden');
  return h;
}
export const roots = [10, 14] as const;
export type Tree = (typeof roots)[number];
export const startingLand = [
  4, 6, 5, 6, 4, 1, 4, 3, 4, 1, 0, 3, 5, 3, 0,
] as const;
export type Feedback =
  | 'ready'
  | 'carry'
  | 'tipped'
  | 'protected'
  | 'full'
  | 'bare'
  | 'pond'
  | 'one'
  | 'both';
export interface Runoff {
  path: number[];
  sink: number;
}
export interface Garden {
  land: number[];
  heldFrom: number | null;
  watered: Tree[];
  courses: Runoff[];
  last: Runoff[];
  feedback: Feedback;
  finished: boolean;
}
export const empty = (): Garden => ({
  land: [...startingLand],
  heldFrom: null,
  watered: [],
  courses: [],
  last: [],
  feedback: 'ready',
  finished: false,
});
const tree = (n: number): n is Tree => n === 10 || n === 14;
const editable = (n: number) =>
  Number.isInteger(n) &&
  n >= 0 &&
  n < startingLand.length &&
  n !== spring &&
  !tree(n);
const neighbors = (n: number, reverse: boolean) => {
  const row = Math.floor(n / columns),
    col = n % columns;
  const list = [
    ...(col > 0 ? [n - 1] : []),
    ...(row < 2 ? [n + columns] : []),
    ...(col < columns - 1 ? [n + 1] : []),
    ...(row > 0 ? [n - columns] : []),
  ];
  return reverse ? list.reverse() : list;
};
export function soil(s: Garden, cell: number): Garden {
  if (s.finished) return s;
  if (!editable(cell)) return { ...s, feedback: 'protected' };
  const land = [...s.land];
  if (s.heldFrom === null) {
    if (heightAt(land, cell) === 0) return { ...s, feedback: 'bare' };
    land[cell] = heightAt(land, cell) - 1;
    return { ...s, land, heldFrom: cell, feedback: 'carry', last: [] };
  }
  if (heightAt(land, cell) >= 7) return { ...s, feedback: 'full' };
  land[cell] = heightAt(land, cell) + 1;
  return { ...s, land, heldFrom: null, feedback: 'tipped', last: [] };
}
function downhill(
  land: readonly number[],
  cell: number,
  reverse: boolean,
): number[] {
  // Follow the steepest drop. A level terrace can convey water to its lowest lip.
  const queue = [{ at: cell, path: [cell] }],
    seen = new Set([cell]);
  for (const { at, path } of queue) {
    if (tree(at)) return path;
    const sides = neighbors(at, reverse);
    const lower = sides
      .filter((n) => heightAt(land, n) < heightAt(land, at))
      .sort((a, b) => heightAt(land, a) - heightAt(land, b));
    const lowest = lower[0];
    if (lowest !== undefined) return [...path, lowest];
    for (const n of sides)
      if (land[n] === land[cell] && !seen.has(n)) {
        seen.add(n);
        queue.push({ at: n, path: [...path, n] });
      }
  }
  return [cell];
}
export function course(land: readonly number[], reverse: boolean): Runoff {
  const path = [spring];
  let at = spring;
  while (!tree(at)) {
    const next = downhill(land, at, reverse);
    const destination = next.at(-1);
    if (next.length === 1 || destination === undefined) break;
    path.push(...next.slice(1));
    at = destination;
  }
  return { path, sink: at };
}
export function shower(s: Garden): Garden {
  if (s.finished) return s;
  if (s.heldFrom !== null) return { ...s, feedback: 'carry' };
  const left = course(s.land, false),
    right = course(s.land, true);
  const last =
    left.path.join(',') === right.path.join(',') ? [left] : [left, right];
  const watered = [...s.watered],
    courses = [...s.courses];
  for (const r of last)
    if (tree(r.sink)) {
      if (!watered.includes(r.sink)) watered.push(r.sink);
      if (!courses.some((old) => old.path.join(',') === r.path.join(',')))
        courses.push(r);
    }
  return {
    ...s,
    watered,
    courses,
    last,
    feedback:
      watered.length === 2
        ? 'both'
        : last.some((r) => tree(r.sink))
          ? 'one'
          : 'pond',
  };
}
export function showGarden(s: Garden): Garden {
  return s.watered.length === 2 && s.heldFrom === null
    ? { ...s, finished: true }
    : s;
}
