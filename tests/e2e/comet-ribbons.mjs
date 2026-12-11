import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { cometRibbon } from './comet-ribbons-route.mjs';
test('Ravi bends the same comet past two ribbon stars', (t) =>
  playStoryEntrances(
    t,
    'comet-ribbons',
    cometRibbon,
    process.env.INFINITY_GALAXY_COMET_HTML,
  ));
