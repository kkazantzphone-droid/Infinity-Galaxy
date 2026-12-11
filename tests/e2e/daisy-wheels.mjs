import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { daisy } from './daisy-wheels-route.mjs';

test('Rosa rolls a flower for both friends and keeps her actual ink drawings', (t) =>
  playStoryEntrances(
    t,
    'daisy-wheels',
    daisy,
    process.env.INFINITY_GALAXY_DAISY_HTML,
  ));
