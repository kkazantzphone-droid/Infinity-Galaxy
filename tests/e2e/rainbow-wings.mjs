import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { wings } from './rainbow-wings-route.mjs';

test('Asha keeps the two ink separations the child printed on their butterflies', (t) =>
  playStoryEntrances(
    t,
    'rainbow-wings',
    wings,
    process.env.INFINITY_GALAXY_WINGS_HTML,
  ));
