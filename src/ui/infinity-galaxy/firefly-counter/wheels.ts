/** The fast wheel advances one notch per flash. Its peg engages the lantern
 * wheel only at the seam. One lantern represents a complete group of flashes. */
export type WheelSize = 3 | 5;
export interface Wheels {
  flashes: number;
  lanterns: number;
}
export const emptyCounter: Wheels = { flashes: 0, lanterns: 0 };
export const counted = (w: Wheels, size: WheelSize) =>
  w.lanterns * size + w.flashes;
export function clickWheel(
  w: Wheels,
  size: WheelSize,
  direction: -1 | 1,
): Wheels {
  const flashes = w.flashes + direction;
  if (flashes === size)
    return w.lanterns === 4 ? w : { lanterns: w.lanterns + 1, flashes: 0 };
  if (flashes < 0)
    return w.lanterns === 0
      ? w
      : { lanterns: w.lanterns - 1, flashes: size - 1 };
  return { ...w, flashes };
}
