export type Colour = 0 | 1 | 2;
export type Direction = 'right' | 'left' | 'down' | 'up';
export type Point = { x: number; y: number };
export type Pool = { colour: Colour; edge: readonly Point[] };
export type Bath = { pools: readonly Pool[]; combed: boolean };
export const clean: Bath = { pools: [], combed: false };
// Coordinates are in tray units. Pulling neighbouring ink away opens a round
// patch at the surface, even when two drops land on the same spot.
export function drop(bath: Bath, colour: Colour, centre: Point): Bath {
  if (bath.pools.length >= 12) return bath;
  const radius = 13;
  const pools = bath.pools.map((pool) => ({
    ...pool,
    edge: pool.edge.map((p) => {
      const dx = p.x - centre.x,
        dy = p.y - centre.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 0.001) return { x: centre.x + radius, y: centre.y };
      const scale = Math.hypot(distance, radius) / distance;
      return { x: centre.x + dx * scale, y: centre.y + dy * scale };
    }),
  }));
  const edge = Array.from({ length: 96 }, (_, i) => {
    const angle = (i * Math.PI) / 48;
    return {
      x: centre.x + Math.cos(angle) * radius,
      y: centre.y + Math.sin(angle) * radius,
    };
  });
  return { pools: [...pools, { colour, edge }], combed: bath.combed };
}
export function comb(bath: Bath, dir: Direction): Bath {
  if (!bath.pools.length) return bath;
  const horizontal = dir === 'right' || dir === 'left';
  const sign = dir === 'right' || dir === 'down' ? 1 : -1;
  return {
    combed: true,
    pools: bath.pools.map((pool) => ({
      ...pool,
      edge: pool.edge.map((p) => {
        const cross = horizontal ? p.y : p.x;
        const bend = sign * 9 * Math.sin((cross * Math.PI) / 15);
        // Fade displacement at the rim so pigment stays on the water.
        const along = horizontal ? p.x : p.y;
        const extent = horizontal ? 120 : 90;
        const delta = bend * Math.max(0, Math.sin((Math.PI * along) / extent));
        return horizontal
          ? { x: p.x + delta, y: p.y }
          : { x: p.x, y: p.y + delta };
      }),
    })),
  };
}
export function printable(bath: Bath) {
  return bath.combed && new Set(bath.pools.map((p) => p.colour)).size >= 2;
}
export function outline(edge: readonly Point[]) {
  return (
    'M' +
    edge.map((p) => p.x.toFixed(2) + ',' + p.y.toFixed(2)).join(' L') +
    ' Z'
  );
}
