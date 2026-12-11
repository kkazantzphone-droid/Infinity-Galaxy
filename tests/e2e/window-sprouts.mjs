import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { sprout } from './window-sprouts-route.mjs';

test('Lotte grows two window plants around shelves and keeps their flowers', (t) =>
  playStoryEntrances(
    t,
    'window-sprouts',
    sprout,
    process.env.INFINITY_GALAXY_SPROUTS_HTML,
  ));
