import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { canoe } from './duckling-canoe-route.mjs';
test('Moss paddles to both ducklings and their twilight family follows the same wake', (t) =>
  playStoryEntrances(
    t,
    'duckling-canoe',
    canoe,
    process.env.INFINITY_GALAXY_CANOE_HTML,
  ));
