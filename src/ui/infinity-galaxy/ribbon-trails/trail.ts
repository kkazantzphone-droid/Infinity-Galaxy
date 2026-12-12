export type Ribbon = 'ring' | 'half-twist';
export type Spot = { station: number; reverse: boolean };
export const stations = 6;

/** The coloured paper faces change at the joined ends only on a twisted strip. */
export function travel(spot: Spot, ribbon: Ribbon, direction: 1 | -1): Spot {
  const next = spot.station + direction;
  const crossesJoin = next < 0 || next === stations;
  return {
    station: (next + stations) % stations,
    reverse:
      crossesJoin && ribbon === 'half-twist' ? !spot.reverse : spot.reverse,
  };
}
