export interface Basket {
  angle: number;
  speed: number;
  onLeaves: number;
  inBowl: number;
  poured: number;
}
export function filledBasket(water: number): Basket {
  return { angle: 0, speed: 0, onLeaves: water, inBowl: 0, poured: 0 };
}
/** One play step with a signed crank impulse and drag. Water moves to the
 * outer bowl only when the turning basket can shed it from the leaves. */
export function turnBasket(b: Basket, impulse: number): Basket {
  const speed = Math.max(-4, Math.min(4, b.speed * 0.75 + impulse));
  const shed = Math.min(b.onLeaves, Math.max(0, speed * speed - 1) * 0.22);
  return {
    ...b,
    angle: (b.angle + speed * 24 + 360) % 360,
    speed,
    onLeaves: b.onLeaves - shed,
    inBowl: b.inBowl + shed,
  };
}
export function brakeBasket(b: Basket): Basket {
  return { ...b, speed: 0 };
}
export function pourBowl(b: Basket): Basket {
  return b.speed === 0 ? { ...b, inBowl: 0, poured: b.poured + b.inBowl } : b;
}
