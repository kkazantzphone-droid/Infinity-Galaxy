import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { sieves } from './shore-sieves-route.mjs';

test('Cleo sifts two beach collections for her castle from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'shore-sieves',
    sieves,
    process.env.INFINITY_GALAXY_SHORE_SIEVES_HTML,
  ));
