import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { patchShop } from './bubble-patch-route.mjs';

test('Mira finds the bubbles, seals both tyres and takes the repaired bicycles to the picnic', (t) =>
  playStoryEntrances(
    t,
    'bubble-patch',
    patchShop,
    process.env.INFINITY_GALAXY_PATCH_HTML,
  ));
