export type Animal = 'bird' | 'fish';
export type Layers = [number, number, number];
export interface WindowPicture {
  animal: Animal;
  layers: Layers;
  angle: number;
}
export const axes = { bird: [39, -32, 54], fish: [-47, 31, 58] } as const;
export const wavelengths = [630, 545, 460] as const;
const rad = Math.PI / 180;
export const wrapAngle = (angle: number) => ((angle % 360) + 360) % 360;
export const newPicture = (animal: Animal): WindowPicture => ({
  animal,
  layers: [0, 0, 0],
  angle: 0,
});
/** Unit linearly polarized light enters the film along the horizontal. Resolve it
 * along the two film axes, give one component a wavelength-dependent phase
 * delay, then project both components on the rotating viewing filter. */
export function transmission(
  angle: number,
  axis: number,
  layers: number,
  wavelength: number,
) {
  const film = axis * rad;
  const relative = (angle - axis) * rad;
  const along = Math.cos(film) * Math.cos(relative);
  const across = -Math.sin(film) * Math.sin(relative);
  const phase = (2 * Math.PI * layers * 795) / wavelength;
  return Math.max(
    0,
    Math.min(
      1,
      along * along + across * across + 2 * along * across * Math.cos(phase),
    ),
  );
}
export function channels(p: WindowPicture, region?: number) {
  const axis = region === undefined ? 0 : (axes[p.animal][region] ?? 0);
  const layers = region === undefined ? 0 : (p.layers[region] ?? 0);
  const band = (w: number) => transmission(p.angle, axis, layers, w);
  return [
    band(wavelengths[0]),
    band(wavelengths[1]),
    band(wavelengths[2]),
  ] as const;
}
export function windowColour(p: WindowPicture, region?: number) {
  const [red, green, blue] = channels(p, region);
  const value = (intensity: number, dark: number, paper: number) =>
    Math.round(dark + (paper - dark) * Math.pow(intensity, 1 / 2.2));
  return `rgb(${value(red, 20, 255)} ${value(green, 32, 242)} ${value(blue, 46, 204)})`;
}
export function addLayer(p: WindowPicture, region: number): WindowPicture {
  if (!Number.isInteger(region) || region < 0 || region > 2) return p;
  const layers: Layers = [...p.layers];
  layers[region] = ((layers[region] ?? 0) + 1) % 4;
  return { ...p, layers };
}
export function litParts(p: WindowPicture) {
  const blank = channels(p)[0];
  return p.layers.map(
    (n, i) => n > 0 && Math.max(...channels(p, i)) - blank > 0.19,
  );
}
export function canHang(p: WindowPicture) {
  return channels(p)[0] < 0.28 && litParts(p).filter(Boolean).length >= 2;
}
