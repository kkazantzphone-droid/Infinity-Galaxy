import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { wagon } from './pumpkin-wagon-route.mjs';
test('Pippa tows actual harvest crates past the gate and replays both wheel tracks at the picnic', (t) =>
  playStoryEntrances(
    t,
    'pumpkin-wagon',
    wagon,
    process.env.INFINITY_GALAXY_WAGON_HTML,
  ));
