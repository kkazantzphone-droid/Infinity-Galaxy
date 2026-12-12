// Ideal toy block and tackle. The basket's support strands shorten equally.
export type Strands = 1 | 2 | 4;
export type Hoist = {
  readonly load: number;
  readonly strands: Strands;
  readonly line: number;
};
export const pawForce = 4;
export const travel = (rig: Hoist) => rig.line / rig.strands;
export const effort = (rig: Hoist) => rig.load / rig.strands;
// Rethreading is possible while the basket rests on the padded floor.
export function thread(rig: Hoist, strands: Strands): Hoist {
  return rig.line === 0 ? { ...rig, strands } : rig;
}
export function haul(rig: Hoist, delta: number, top: number): Hoist {
  if (
    !Number.isFinite(delta) ||
    top <= 0 ||
    !Number.isFinite(top) ||
    (delta > 0 && effort(rig) > pawForce)
  )
    return rig;
  const line = Math.max(0, Math.min(top * rig.strands, rig.line + delta));
  return line === rig.line ? rig : { ...rig, line };
}
