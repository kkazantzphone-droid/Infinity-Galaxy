export type Hooks = readonly [number, number];
export const startingHooks: Hooks = [3, 3];
export function weights(stage: number): Hooks {
  return stage === 0 ? [2, 1] : [1, 2];
}
export function torque(stage: number, [moon, stars]: Hooks) {
  const [left, right] = weights(stage);
  return right * stars - left * moon;
}
