export type Beach = 'pearl' | 'coral';
export type Mesh = 'coarse' | 'fine';
export type Kind = 'shell' | 'glass' | 'sand';
export type Level = 0 | 1 | 2;
export interface Piece {
  id: number;
  x: number;
  size: number;
  kind: Kind;
  level: Level;
}
export interface Basket {
  beach: Beach;
  top: Mesh;
  offset: number;
  pieces: Piece[];
}
export const travel = 34;
const spots = [149, 189, 230, 270, 312, 351, 391, 432, 473];
const sizes = {
  pearl: [32, 16, 6, 6, 18, 32, 5, 16, 7],
  coral: [6, 33, 18, 7, 5, 16, 34, 6, 18],
};
export const kindOf = (size: number): Kind =>
  size > 24 ? 'shell' : size > 12 ? 'glass' : 'sand';
export const reverse = (mesh: Mesh): Mesh =>
  mesh === 'coarse' ? 'fine' : 'coarse';
export const span = (mesh: Mesh) => (mesh === 'coarse' ? 24 : 12);
export const rowY = (level: Level) => [145, 240, 337][level] ?? 337;
export const apertures = (offset: number, row: 0 | 1) =>
  Array.from({ length: 8 }, (_, i) => 145 + i * 48 + offset + row * 13);
export function scoop(beach: Beach, top: Mesh = 'coarse'): Basket {
  return {
    beach,
    top,
    offset: 0,
    pieces: sizes[beach].map((size, id) => ({
      id,
      x: spots[id] ?? 312,
      size,
      kind: kindOf(size),
      level: 0,
    })),
  };
}
export function fits(
  x: number,
  size: number,
  holes: readonly number[],
  width: number,
) {
  return holes.some(
    (center) => Math.abs(center - x) + size / 2 <= width / 2 + 1e-8,
  );
}
function advance(
  p: Piece,
  dx: number,
  offset: number,
  top: Mesh,
  upper: number[],
  lower: number[],
): Piece {
  if (p.level === 2) return p;
  const friction = p.kind === 'shell' ? 0.32 : p.kind === 'glass' ? 0.13 : 0.07;
  const x = Math.min(499 + offset, Math.max(121 + offset, p.x + dx * friction));
  const width = span(p.level === 0 ? top : reverse(top));
  const level: Level = fits(x, p.size, p.level === 0 ? upper : lower, width)
    ? p.level === 0
      ? 1
      : 2
    : p.level;
  return { ...p, x, level };
}
export function shake(b: Basket, target: number): Basket {
  const end = Math.min(travel, Math.max(-travel, target)),
    delta = end - b.offset;
  if (delta === 0) return b;
  // Subdivide fast drags so a small grain cannot skip a narrow opening.
  const steps = Math.ceil(Math.abs(delta)),
    dx = delta / steps;
  let pieces = b.pieces;
  for (let i = 1; i <= steps; i++) {
    const offset = b.offset + dx * i,
      upper = apertures(offset, 0),
      lower = apertures(offset, 1);
    pieces = pieces.map((p) => advance(p, dx, offset, b.top, upper, lower));
  }
  return { ...b, offset: end, pieces };
}
export function sorted(b: Basket) {
  return (
    b.top === 'coarse' &&
    b.pieces.every(
      (p) => p.level === (p.kind === 'shell' ? 0 : p.kind === 'glass' ? 1 : 2),
    )
  );
}
export const toggle = (b: Basket) => scoop(b.beach, reverse(b.top));
export const refill = (b: Basket) => scoop(b.beach, b.top);
