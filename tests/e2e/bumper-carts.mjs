import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { bumperCarts } from './bumper-carts-route.mjs';
test('Beni bumps and couples two loaded flower carts and replays their actual stops', (t) =>
  playStoryEntrances(
    t,
    'bumper-carts',
    bumperCarts,
    process.env.INFINITY_GALAXY_BUMPER_CARTS_HTML,
  ));
