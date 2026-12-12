// Volumes share one unit. All stones rest fully submerged on the pitcher floor.
export const stones = [1, 2, 3, 4] as const;
export type Stone = (typeof stones)[number];
export type Pitcher = {
  readonly baseArea: number;
  readonly rim: number;
  readonly water: number;
  readonly bed: readonly Stone[];
};
const occupied = (bed: readonly Stone[]) =>
  bed.reduce<number>((total, stone) => total + stone, 0);
export const level = (jar: Pitcher) =>
  (jar.water + occupied(jar.bed)) / jar.baseArea;
export function drop(jar: Pitcher, stone: Stone): Pitcher {
  if (jar.bed.includes(stone)) return jar;
  const bed = [...jar.bed, stone];
  const freeVolume = jar.baseArea * jar.rim - occupied(bed);
  if (freeVolume < 0) return jar;
  return { ...jar, bed, water: Math.min(jar.water, freeVolume) };
}
export function lift(jar: Pitcher, stone: Stone): Pitcher {
  return { ...jar, bed: jar.bed.filter((s) => s !== stone) };
}
