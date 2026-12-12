/** Index is the pictogram on a bead. Each bead can occupy only one place. */
export type Place = 'tray' | 'left' | 'right';
export type Core = 'solid' | 'hollow';
export type Tilt = 'left' | 'level' | 'right';
export function weigh(
  places: readonly Place[],
  secret: number,
  core: Core,
): Tilt {
  let difference = 0;
  places.forEach((place, bead) => {
    const weight = bead !== secret ? 4 : core === 'solid' ? 5 : 3;
    difference += place === 'left' ? weight : place === 'right' ? -weight : 0;
  });
  return difference === 0 ? 'level' : difference > 0 ? 'left' : 'right';
}
/** Keep exactly the explanations consistent with this observation. */
export function remaining(
  previous: readonly number[],
  places: readonly Place[],
  tilt: Tilt,
  core: Core,
) {
  return previous.filter((bead) => weigh(places, bead, core) === tilt);
}
