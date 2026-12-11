import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { roundup } from './meadow-roundup-route.mjs';

test('Bram brings both original flocks through their painted gates', (t) =>
  playStoryEntrances(
    t,
    'meadow-roundup',
    roundup,
    process.env.INFINITY_GALAXY_ROUNDUP_HTML,
  ));
