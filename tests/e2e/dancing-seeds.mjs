import test from 'node:test';
import { dancingSeeds } from './dancing-seeds-route.mjs';
import { playStoryEntrances } from './story-entrances.mjs';

test('Pico makes two quiet seed patterns and replays their original movements', (t) =>
  playStoryEntrances(
    t,
    'dancing-seeds',
    dancingSeeds,
    process.env.INFINITY_GALAXY_DANCING_SEEDS_HTML,
  ));
