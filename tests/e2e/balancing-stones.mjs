import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { stones } from './balancing-stones-route.mjs';
test('Zefi rebuilds two stable trail markers from six real stone shapes', (t) =>
  playStoryEntrances(
    t,
    'balancing-stones',
    stones,
    process.env.INFINITY_GALAXY_STONES_HTML,
  ));
