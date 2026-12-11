import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { band } from './puddle-band-route.mjs';
test('Pia conducts two live puddle performances, including holds, accents and rests', (t) =>
  playStoryEntrances(
    t,
    'puddle-band',
    band,
    process.env.INFINITY_GALAXY_BAND_HTML,
  ));
