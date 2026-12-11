import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { fences } from './meadow-fences-route.mjs';

test('Bess keeps both meadow pens from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'meadow-fences',
    fences,
    process.env.INFINITY_GALAXY_MEADOW_FENCES_HTML,
  ));
