/** Each physical stamp occurs once. Two different stamps must span the whole strip. */
export const POSTAL_ORDERS = [
  { width: 3, stamps: [2, 4, 1] },
  { width: 5, stamps: [4, 2, 3] },
  { width: 6, stamps: [3, 4, 2] },
] as const;

export type Postbag = {
  readonly delivered: number;
  readonly chosen: readonly number[];
  readonly tried: number | null;
};

export function openPostbag(): Postbag {
  return { delivered: 0, chosen: [], tried: null };
}

export function remainingPostage(bag: Postbag): number {
  const order = POSTAL_ORDERS[bag.delivered];
  return order
    ? order.width - bag.chosen.reduce((sum, size) => sum + size, 0)
    : 0;
}

export function canFitStamp(bag: Postbag, size: number): boolean {
  const order = POSTAL_ORDERS[bag.delivered];
  if (!order || bag.chosen.length === 2 || bag.chosen.includes(size))
    return false;
  const stamps: readonly number[] = order.stamps;
  if (!stamps.includes(size)) return false;
  const remaining = remainingPostage(bag) - size;
  return bag.chosen.length === 1
    ? remaining === 0
    : stamps.some((other) => other !== size && other === remaining);
}

export function placeStamp(bag: Postbag, size: number): Postbag {
  if (!POSTAL_ORDERS[bag.delivered] || bag.chosen.length === 2) return bag;
  if (!canFitStamp(bag, size)) return { ...bag, tried: size };
  return { ...bag, chosen: [...bag.chosen, size], tried: null };
}

export function liftStamp(bag: Postbag): Postbag {
  return { ...bag, chosen: bag.chosen.slice(0, -1), tried: null };
}

export function postLetter(bag: Postbag): Postbag {
  if (
    !POSTAL_ORDERS[bag.delivered] ||
    bag.chosen.length !== 2 ||
    remainingPostage(bag) !== 0
  )
    return bag;
  return { delivered: bag.delivered + 1, chosen: [], tried: null };
}
