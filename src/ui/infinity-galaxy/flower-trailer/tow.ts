/** The tow pin sits at the rear axle of the pedal cart. Distances are in the
 * same units as the lane. Angles are in radians. Negative travel backs up. */
export interface Rig {
  x: number;
  y: number;
  heading: number;
  trailer: number;
}
const wheelbase = 3,
  tongue = 4;
export function axle(p: Rig) {
  return {
    x: p.x - tongue * Math.cos(p.trailer),
    y: p.y - tongue * Math.sin(p.trailer),
  };
}
export function pedal(start: Rig, steer: number, distance: number) {
  const steps = Math.ceil(Math.abs(distance) / 0.05);
  if (steps === 0) return start;
  const ds = distance / steps,
    curvature = Math.tan(Math.min(0.55, Math.max(-0.55, steer))) / wheelbase;
  let p = start;
  for (let i = 0; i < steps; i++) {
    const h = p.heading + (curvature * ds) / 2;
    const midTrailer =
      p.trailer + (ds * Math.sin(p.heading - p.trailer)) / (2 * tongue);
    const heading = p.heading + curvature * ds;
    const trailer = p.trailer + (ds * Math.sin(h - midTrailer)) / tongue;
    if (Math.cos(heading - trailer) < 0.42) break;
    p = {
      x: p.x + ds * Math.cos(h),
      y: p.y + ds * Math.sin(h),
      heading,
      trailer,
    };
  }
  return p;
}
