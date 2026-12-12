export type GardenMap = readonly (readonly number[])[];
export type Flower = 'star' | 'bell' | 'daisy' | 'pearl';
export const gardens: readonly [GardenMap, GardenMap] = [
  [
    [0, 0, 1, 1],
    [0, 2, 4, 1],
    [3, 2, 4, 4],
    [3, 3, 4, 4],
  ],
  [
    [0, 1, 1, 2],
    [0, 0, 1, 2],
    [3, 4, 4, 2],
    [3, 3, 5, 5],
  ],
];
export function borders(map: GardenMap): [number, number][] {
  const edges = new Map<string, [number, number]>();
  map.forEach((row, y) =>
    row.forEach((bed, x) => {
      for (const other of [row[x + 1], map[y + 1]?.[x]]) {
        if (other === undefined || bed === other) continue;
        const edge: [number, number] = [
          Math.min(bed, other),
          Math.max(bed, other),
        ];
        edges.set(edge.join(','), edge);
      }
    }),
  );
  return [...edges.values()];
}
export function inspectGarden(
  map: GardenMap,
  flowers: readonly (Flower | null)[],
) {
  const clashes = borders(map).filter(
    ([a, b]) => flowers[a] != null && flowers[a] === flowers[b],
  );
  return {
    clashes,
    complete:
      clashes.length === 0 &&
      map.every((row) => row.every((bed) => flowers[bed] != null)),
  };
}
