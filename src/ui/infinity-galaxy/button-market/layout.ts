import { sorted, type Good, type Market } from './barter';
export type Point = { x: number; y: number };
export const cloth = { x: 335, y: 204 },
  lapel = { x: 460, y: 265 };
export function shelf(s: Market, id: Good): Point {
  const holding = sorted([...s.bag, ...s.cloth, ...s.pinned]),
    index = holding.indexOf(id);
  if (s.phase !== 'trade') return { x: 192 + index * 92, y: 337 };
  return { x: 350 + (index - (holding.length - 1) / 2) * 119, y: 327 };
}
export function onCloth(s: Market, id: Good): Point {
  return {
    x: cloth.x + (s.cloth.indexOf(id) - (s.cloth.length - 1) / 2) * 57,
    y: cloth.y,
  };
}
export const onOffer = (i: number, n: number): Point => ({
  x: 499 + (i - (n - 1) / 2) * 52,
  y: 205,
});
export const onCard = (i: number, n: number): Point => ({
  x: 287 + (i - (n - 1) / 2) * 53,
  y: 91,
});
export const onTradingCloth = (p: Point) =>
  p.x >= 213 && p.x <= 442 && p.y >= 147 && p.y <= 264;
