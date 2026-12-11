// A vertical peg on level ground at 45 degrees north on the equinox.
// Solar noon is zero. Positive hour angles are afternoon, coordinates east/north.
export type Point = { readonly east: number; readonly north: number };
const radians = (degrees: number) => (degrees * Math.PI) / 180;
export function shadowTip(hoursFromNoon: number, height: number): Point | null {
  if (
    !Number.isFinite(hoursFromNoon) ||
    Math.abs(hoursFromNoon) >= 6 ||
    !(height > 0) ||
    !Number.isFinite(height)
  )
    return null;
  const angle = radians(15 * hoursFromNoon),
    latitude = radians(45);
  const altitudeComponent = Math.cos(latitude) * Math.cos(angle);
  return {
    east: (height * Math.sin(angle)) / altitudeComponent,
    north: (height * Math.sin(latitude) * Math.cos(angle)) / altitudeComponent,
  };
}
export function meetsMarker(
  tip: Point | null,
  mark: Point,
  radius: number,
): boolean {
  return (
    tip !== null &&
    Math.hypot(tip.east - mark.east, tip.north - mark.north) <= radius
  );
}
