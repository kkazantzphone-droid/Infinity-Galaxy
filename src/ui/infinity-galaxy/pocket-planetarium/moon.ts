export type Show = {
  angle: number;
  keepsakes: readonly number[];
  missed: boolean;
  finished: boolean;
};

export const opening: Show = {
  angle: 0,
  keepsakes: [],
  missed: false,
  finished: false,
};
export const wishes = [60, 270] as const;
export const earth = { x: 196, y: 223 };
export const orbitRadius = 101;
const radians = Math.PI / 180;

export function wrap(angle: number) {
  return ((angle % 360) + 360) % 360;
}

export function moonPosition(angle: number) {
  return {
    x: earth.x - orbitRadius * Math.cos(angle * radians),
    y: earth.y + orbitRadius * Math.sin(angle * radians),
  };
}

export function positionAngle(x: number, y: number) {
  return wrap(Math.atan2(y - earth.y, earth.x - x) / radians);
}

export function illuminated(angle: number) {
  return (1 - Math.cos(angle * radians)) / 2;
}

// Seen from Earth, the sphere's day/night boundary projects as half of an ellipse.
// The caller mirrors this outline on the waning half of the orbit.
export function litOutline(angle: number, radius: number) {
  const c = Math.cos(angle * radians);
  if (c > 0.99999) return '';
  const top = '0 ' + -radius,
    bottom = '0 ' + radius;
  const outer = 'M ' + top + ' A ' + radius + ' ' + radius + ' 0 0 1 ' + bottom;
  if (Math.abs(c) < 0.00001) return outer + ' Z';
  return (
    outer +
    ' A ' +
    Math.abs(c) * radius +
    ' ' +
    radius +
    ' 0 0 ' +
    (c < 0 ? 1 : 0) +
    ' ' +
    top +
    ' Z'
  );
}

export function turn(show: Show, angle: number): Show {
  if (show.finished || !Number.isFinite(angle)) return show;
  return { ...show, angle: wrap(Math.round(angle * 10) / 10), missed: false };
}

export function presentMoon(show: Show): Show {
  if (show.finished) return show;
  const wish = wishes[show.keepsakes.length];
  if (wish === undefined) return { ...show, finished: true, missed: false };
  const distance = Math.abs(wrap(show.angle - wish + 180) - 180);
  if (distance > 18) return { ...show, missed: true };
  return { ...show, keepsakes: [...show.keepsakes, show.angle], missed: false };
}
