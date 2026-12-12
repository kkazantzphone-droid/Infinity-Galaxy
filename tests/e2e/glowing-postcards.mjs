import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { postcards } from './glowing-postcards-route.mjs';

test('Kiko wires two glowing postcards and keeps their working copper paths', (t) =>
  playStoryEntrances(
    t,
    'glowing-postcards',
    postcards,
    process.env.INFINITY_GALAXY_POSTCARDS_HTML,
  ));
