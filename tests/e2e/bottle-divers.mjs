import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { bottleDive } from './bottle-divers-route.mjs';
test('Kalle’s bell divers fetch two shells by squeezing their bottle', (t) =>
  playStoryEntrances(
    t,
    'bottle-divers',
    bottleDive,
    process.env.INFINITY_GALAXY_DIVERS_HTML,
  ));
