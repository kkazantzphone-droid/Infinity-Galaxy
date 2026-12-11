import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { skipping } from './skipping-pond-route.mjs';
test('Milly rings both shell chimes with personally skimmed ripples', (t) =>
  playStoryEntrances(
    t,
    'skipping-pond',
    skipping,
    process.env.INFINITY_GALAXY_SKIPPING_HTML,
  ));
