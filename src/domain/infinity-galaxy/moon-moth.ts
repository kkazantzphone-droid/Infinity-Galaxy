/** The left and right wings each have three columns viewed left to right. */
export const wingWidth = 3;
export const moonMothMarks = [
  { square: 0, shape: 'star' },
  { square: 5, shape: 'moon' },
  { square: 7, shape: 'flower' },
] as const;

export function reflectedWingSquare(square: number): number {
  const row = Math.floor(square / wingWidth);
  return row * wingWidth + (wingWidth - 1 - (square % wingWidth));
}

export function placeWingMark(placed: number, square: number): number {
  const mark = moonMothMarks[placed];
  return mark && square === reflectedWingSquare(mark.square)
    ? placed + 1
    : placed;
}
