import test from 'node:test';
import { hiddenFlowerClay } from './hidden-flower-clay-route.mjs';
import { playStoryEntrances } from './story-entrances.mjs';

test('Junia cuts two clay gifts and reveals the patterns inside', (t) =>
  playStoryEntrances(
    t,
    'hidden-flower-clay',
    hiddenFlowerClay,
    process.env.INFINITY_GALAXY_HIDDEN_FLOWER_CLAY_HTML,
  ));
