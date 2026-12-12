/** Distances use quarter-tooth units. The lever can sweep two and a half teeth. */
export const toothPitch = 4;
export const leverStop = 10;
export interface PressPosition {
  lever: number;
  wheel: number;
}
export const atRest: PressPosition = { lever: 0, wheel: 0 };

export function moveLever(
  position: PressPosition,
  target: number,
): PressPosition {
  const lever = Math.max(0, Math.min(leverStop, Math.round(target)));
  const travel = lever - position.lever;
  let wheel = position.wheel;
  if (travel > 0) {
    // The driving pawl may need to take up slack before catching a tooth.
    const gap =
      (((wheel - position.lever) % toothPitch) + toothPitch) % toothPitch;
    wheel += Math.max(0, travel - gap);
  } else {
    // Ribbon tension draws back only as far as the last holding-pawl click.
    const held = wheel - (wheel % toothPitch);
    wheel = Math.max(held, wheel + travel);
  }
  return { lever, wheel };
}
