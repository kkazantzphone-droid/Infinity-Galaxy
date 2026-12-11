import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { waxFish } from './wax-fish-route.mjs';
test('Aster waxes and washes two paper fish and hangs the actual paintings at the pier', (t) =>
  playStoryEntrances(
    t,
    'wax-fish',
    waxFish,
    process.env.INFINITY_GALAXY_WAX_FISH_HTML,
  ));
