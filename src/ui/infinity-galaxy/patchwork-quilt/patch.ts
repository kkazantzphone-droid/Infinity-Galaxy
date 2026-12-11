type Cell = readonly [number, number];
export type Patch = 'leaf' | 'berry' | 'ray' | 'rain';
const corner: readonly Cell[] = [
  [0, 0],
  [1, 0],
  [0, 1],
];
const stripe: readonly Cell[] = [
  [0, 0],
  [1, 0],
  [2, 0],
];
export type Placement = {
  readonly patch: Patch;
  readonly cells: readonly Cell[];
};
export type Quilt = readonly Placement[];
export function footprint(patch: Patch, turns: number): Cell[] {
  let points: readonly Cell[] =
    patch === 'leaf' || patch === 'berry' ? corner : stripe;
  for (let turn = 0; turn < ((turns % 4) + 4) % 4; turn++)
    points = points.map(([x, y]) => [-y, x]);
  const minX = Math.min(...points.map(([x]) => x)),
    minY = Math.min(...points.map(([, y]) => y));
  return points.map(([x, y]) => [x - minX, y - minY]);
}
export function place(
  quilt: Quilt,
  patch: Patch,
  turns: number,
  col: number,
  row: number,
  width: number,
  height: number,
): Quilt {
  const cells: Cell[] = footprint(patch, turns).map(([x, y]) => [
    x + col,
    y + row,
  ]);
  const rest = quilt.filter((p) => p.patch !== patch);
  if (
    cells.some(
      ([x, y]) =>
        x < 0 ||
        y < 0 ||
        x >= width ||
        y >= height ||
        rest.some((p) => p.cells.some(([px, py]) => px === x && py === y)),
    )
  )
    return quilt;
  return [...rest, { patch, cells }];
}
export const covered = (quilt: Quilt, width: number, height: number) =>
  quilt.reduce((sum, p) => sum + p.cells.length, 0) === width * height;
