import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { beadRoll } from './paper-beads-route.mjs';
test('Momo winds real paper onto two worn parade beads', (t) =>
  playStoryEntrances(
    t,
    'paper-beads',
    beadRoll,
    process.env.INFINITY_GALAXY_BEADS_HTML,
  ));
