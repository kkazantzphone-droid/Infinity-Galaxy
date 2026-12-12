/** A tabletop ferry on a spring-driven current. All forces are play units. */
export function holdingForce(wraps: number, tail: number) {
  const contact = Math.max(0, Math.min(3, wraps)) * 2 * Math.PI;
  return Math.max(0, tail) * Math.exp(0.14 * contact);
}
export function drift(
  position: number,
  load: number,
  wraps: number,
  tail: number,
) {
  const slip = Math.max(0, load - holdingForce(wraps, tail));
  return Math.min(12, Math.max(0, position) + slip * 0.6);
}
