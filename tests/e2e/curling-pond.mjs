import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { curlStone } from './curling-pond-route.mjs';
test('Demi brushes two ice lanes and keeps the paths her stones actually took', (t) =>
  playStoryEntrances(
    t,
    'curling-pond',
    curlStone,
    process.env.INFINITY_GALAXY_CURLING_POND_HTML,
  ));
