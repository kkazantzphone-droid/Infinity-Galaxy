import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { pebblePaths } from './pebble-paths-route.mjs';
test('Etta regrades finite gravel to guide both ibex to their flowers', (t) =>
  playStoryEntrances(
    t,
    'pebble-paths',
    pebblePaths,
    process.env.INFINITY_GALAXY_PEBBLE_PATHS_HTML,
  ));
