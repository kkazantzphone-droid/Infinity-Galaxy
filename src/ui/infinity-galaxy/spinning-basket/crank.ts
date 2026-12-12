import { filledBasket, turnBasket, type Basket } from './spinner';

export const hub = { x: 331, y: 199 };
export const crankRadius = 72;
export const clickAngle = 22.5;
export type Drive = { basket: Basket; hand: number; carry: number };
export const freshDrive = (capacity: number): Drive => ({
  basket: filledBasket(capacity),
  hand: 0,
  carry: 0,
});
export const bearing = (x: number, y: number) =>
  (Math.atan2(y - hub.y, x - hub.x) * 180) / Math.PI;
export const shortTurn = (from: number, to: number) =>
  ((((to - from + 540) % 360) + 360) % 360) - 180;
export function handAt(angle: number) {
  const theta = (angle * Math.PI) / 180;
  return {
    x: hub.x + crankRadius * Math.cos(theta),
    y: hub.y + crankRadius * Math.sin(theta),
  };
}
// The external hand travels continuously. Each successive tooth advances the freely coasting basket.
export function followHand(d: Drive, delta: number): Drive {
  const total = d.carry + delta,
    n = Math.trunc((total + Math.sign(total) * 1e-8) / clickAngle);
  let basket = d.basket;
  for (let i = 0; i < Math.abs(n); i++)
    basket = turnBasket(basket, Math.sign(n) * 1.25);
  return { basket, hand: d.hand + delta, carry: total - n * clickAngle };
}
export function pushButton(d: Drive, impulse: number): Drive {
  return {
    basket: turnBasket(d.basket, impulse),
    hand: d.hand + Math.sign(impulse) * clickAngle,
    carry: 0,
  };
}
export const collectorOuter = 106,
  collectorInner = 91;
export function waterRadius(amount: number, capacity: number) {
  const fraction = Math.max(0, Math.min(1, amount / capacity));
  return Math.sqrt(
    collectorOuter ** 2 -
      (collectorOuter ** 2 - collectorInner ** 2) * fraction,
  );
}
export function meteredPour(b: Basket, fraction: number): Basket {
  if (b.speed !== 0) return b;
  const d = b.inBowl * Math.min(1, Math.max(0, fraction));
  return { ...b, inBowl: b.inBowl - d, poured: b.poured + d };
}
