import { describe, expect, it } from 'vitest';
import {
  transmission,
  newPicture,
  channels,
  canHang,
  addLayer,
  wrapAngle,
  windowColour,
} from '../../src/ui/infinity-galaxy/secret-light-pictures/filters';
describe('a transparent film window', () => {
  it('follows the square cosine through bare filters at every orientation and wavelength', () => {
    for (const axis of [-45, 0, 29])
      for (const angle of [0, 15, 45, 75, 90, 135, 180])
        for (const wavelength of [460, 545, 630])
          expect(transmission(angle, axis, 0, wavelength)).toBeCloseTo(
            Math.cos((angle * Math.PI) / 180) ** 2,
            10,
          );
  });
  it('leaves a film parallel to the incident polarization colourless', () => {
    for (const wavelength of [460, 545, 630])
      expect(transmission(60, 0, 3, wavelength)).toBeCloseTo(0.25, 10);
  });
  it('separates wavelengths under crossed filters and changes them when a layer is added', () => {
    const bird = { ...newPicture('bird'), angle: 90 };
    const once = addLayer(bird, 0),
      twice = addLayer(once, 0);
    expect(
      Math.max(...channels(once, 0)) - Math.min(...channels(once, 0)),
    ).toBeGreaterThan(0.25);
    expect(windowColour(once, 0)).not.toBe(windowColour(twice, 0));
    expect(once.layers).toEqual([1, 0, 0]);
    expect(bird.layers).toEqual([0, 0, 0]);
  });
  it('gives complementary intensities at perpendicular viewing angles', () => {
    for (const wavelength of [460, 545, 630])
      expect(
        transmission(38, -32, 3, wavelength) +
          transmission(128, -32, 3, wavelength),
      ).toBeCloseTo(1, 10);
  });
  it('needs two actual bright patches and a dark bare window for each animal', () => {
    for (const animal of ['bird', 'fish'] as const) {
      const one = addLayer(newPicture(animal), 0),
        two = addLayer(one, 2);
      expect(canHang({ ...one, angle: 90 })).toBe(false);
      expect(canHang(two)).toBe(false);
      expect(canHang({ ...two, angle: 80 })).toBe(true);
      expect(addLayer(addLayer(addLayer(two, 0), 0), 0).layers[0]).toBe(0);
    }
    expect(wrapAngle(-15)).toBe(345);
  });
});
