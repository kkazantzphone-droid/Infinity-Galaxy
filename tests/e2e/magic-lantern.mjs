import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { lantern } from './magic-lantern-route.mjs';

test('Pru focuses two upright lantern pictures and keeps their real sizes from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'magic-lantern',
    lantern,
    process.env.INFINITY_GALAXY_LENS_HTML,
  ));
