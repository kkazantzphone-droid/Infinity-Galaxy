import test from 'node:test';
import { clotheslineParade } from './clothesline-parade-route.mjs';
import { playStoryEntrances } from './story-entrances.mjs';

test('Brina hangs two personal garments by their real pegs', (t) =>
  playStoryEntrances(
    t,
    'clothesline-parade',
    clotheslineParade,
    process.env.INFINITY_GALAXY_CLOTHESLINE_HTML,
  ));
