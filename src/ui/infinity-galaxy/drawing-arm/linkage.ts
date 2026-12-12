export interface Point {
  x: number;
  y: number;
}
const scale = (point: Point, factor: number) => ({
  x: point.x * factor,
  y: point.y * factor,
});
const add = (a: Point, b: Point) => ({ x: a.x + b.x, y: a.y + b.y });
/** Equal 12-unit tracer links meet at a swivelling elbow. Both extension pins
 * use the same ratio, keeping the outer four joints a parallelogram. */
export function pose(tracer: Point, ratio: 1.5 | 2) {
  const reach = Math.hypot(tracer.x, tracer.y);
  if (!Number.isFinite(reach) || reach === 0 || reach > 24) return null;
  const normal = { x: -tracer.y / reach, y: tracer.x / reach };
  const elbow = add(
    scale(tracer, 0.5),
    scale(normal, Math.sqrt(144 - (reach * reach) / 4)),
  );
  const forearm = { x: tracer.x - elbow.x, y: tracer.y - elbow.y };
  const railPin = scale(elbow, ratio);
  const farJoint = add(elbow, scale(forearm, ratio));
  const nib = add(railPin, scale(forearm, ratio));
  return { elbow, railPin, farJoint, nib };
}
