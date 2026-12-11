import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { foilBoat } from './foil-boat-pond-route.mjs';

test('Faye folds and loads two floating boats, then finds both at the fair', (t) =>
  playStoryEntrances(
    t,
    'foil-boat-pond',
    foilBoat,
    process.env.INFINITY_GALAXY_FOIL_HTML,
  ));
