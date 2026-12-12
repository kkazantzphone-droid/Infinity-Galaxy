/** Ideal sealed water circuit. Heights are measured from the bottom stops.
 * The input piston has unit face area and six units of travel. */
export type Barrel = 1 | 2 | 3;
export const windows = [
  [2.5, 3],
  [1.5, 2],
] as const;
export interface StageLift {
  area: Barrel;
  stroke: number;
}
const travel = 6,
  stageCeiling = 4;
export const resting = (area: Barrel = 1): StageLift => ({ area, stroke: 0 });
export const height = (lift: StageLift) => lift.stroke / lift.area;
export function fit(lift: StageLift, area: Barrel): StageLift {
  return lift.stroke === 0 ? resting(area) : lift;
}
/** Positive input compresses the water chamber. The paw can only move
 * against loads whose pressure it can balance. The return is controlled. */
export function push(
  lift: StageLift,
  delta: number,
  pawForce: number,
  load: number,
): StageLift {
  if (delta > 0 && pawForce * lift.area < load) return lift;
  const limit = Math.min(travel, stageCeiling * lift.area);
  const stroke = Math.max(0, Math.min(limit, lift.stroke + delta));
  return stroke === lift.stroke ? lift : { ...lift, stroke };
}
