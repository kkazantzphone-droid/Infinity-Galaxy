import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { brushes } from './pony-brushes-route.mjs';
test('Margot styles two real wool manes for the puppet theatre', (t) =>
  playStoryEntrances(
    t,
    'pony-brushes',
    brushes,
    process.env.INFINITY_GALAXY_BRUSHES_HTML,
  ));
