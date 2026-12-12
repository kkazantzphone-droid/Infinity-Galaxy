import test from 'node:test';
import { laceCards } from './lace-up-cards-route.mjs';
import { playStoryEntrances } from './story-entrances.mjs';

test('Lotta threads two cards and hangs their own front and back stitches', (t) =>
  playStoryEntrances(
    t,
    'lace-up-cards',
    laceCards,
    process.env.INFINITY_GALAXY_LACE_CARDS_HTML,
  ));
