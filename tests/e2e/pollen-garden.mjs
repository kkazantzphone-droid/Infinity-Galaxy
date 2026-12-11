import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { pollen } from './pollen-garden-route.mjs';

test('Aya carries pollen between real flowers and opens both seed pods', (t) =>
  playStoryEntrances(
    t,
    'pollen-garden',
    pollen,
    process.env.INFINITY_GALAXY_POLLEN_HTML,
  ));
