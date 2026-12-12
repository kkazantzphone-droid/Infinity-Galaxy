export type Side = 'L' | 'R';
export const pocket = (path: readonly Side[]) =>
  path.filter((step) => step === 'R').length;
export function distinctArrival(
  path: readonly Side[],
  earlier: readonly Side[][],
  depth: number,
  goal: number,
) {
  return (
    path.length === depth &&
    pocket(path) === goal &&
    earlier.every((other) => other.join('') !== path.join(''))
  );
}
