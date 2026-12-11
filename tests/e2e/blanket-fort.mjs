import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { fort } from './blanket-fort-route.mjs';

test('Penny settles both guests under their own blanket from both ordinary entrances', (t) =>
  playStoryEntrances(
    t,
    'blanket-fort',
    fort,
    process.env.INFINITY_GALAXY_FORT_HTML,
  ));
