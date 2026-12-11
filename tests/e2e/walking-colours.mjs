import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { colours } from './walking-colours-route.mjs';
test('Bibi makes and hangs two personally separated ink ribbons', (t) =>
  playStoryEntrances(
    t,
    'walking-colours',
    colours,
    process.env.INFINITY_GALAXY_COLOURS_HTML,
  ));
