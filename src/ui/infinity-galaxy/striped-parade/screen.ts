/** Four equal-width strips from successive poses repeat across the print.
 * Distances are in strip widths. The screen has one opening per period. */
export const period = 4;
const wrap = (x: number) => ((x % period) + period) % period;
export const poseAt = (x: number) => Math.floor(wrap(x));
export function openAt(x: number, offset: number, width: number) {
  return wrap(x - offset) < Math.min(period, Math.max(0, width));
}
export interface Band {
  pose: number;
  left: number;
  right: number;
}
/** Visible pieces of the printed stripes within one repeating four-strip tile. */
export function bands(offset: number, width: number): Band[] {
  const left = wrap(offset),
    size = Math.min(period, Math.max(0, width)),
    result: Band[] = [];
  for (let pose = 0; pose < period; pose++) {
    for (const start of [left - period, left]) {
      const lo = Math.max(start, pose),
        hi = Math.min(start + size, pose + 1);
      if (hi > lo) result.push({ pose, left: lo, right: hi });
    }
  }
  return result;
}
