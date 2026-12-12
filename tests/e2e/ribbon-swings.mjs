import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { ribbonSwing } from './ribbon-swings-route.mjs';
test('Cora moves each outside ribbon across the middle and hangs both original ropes', (t) =>
  playStoryEntrances(
    t,
    'ribbon-swings',
    ribbonSwing,
    process.env.INFINITY_GALAXY_SWINGS_HTML,
  ));
