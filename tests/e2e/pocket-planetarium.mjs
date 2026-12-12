import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { planetarium } from './pocket-planetarium-route.mjs';

test('Pocket Planetarium is playable from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'pocket-planetarium',
    planetarium,
    process.env.INFINITY_GALAXY_PLANETARIUM_HTML,
  ));
