import test from 'node:test';
import { colourDiscs } from './spinning-colour-discs-route.mjs';
import { playStoryEntrances } from './story-entrances.mjs';

test('Kaisa spins and keeps two personally mixed colour discs', (t) =>
  playStoryEntrances(
    t,
    'spinning-colour-discs',
    colourDiscs,
    process.env.INFINITY_GALAXY_COLOUR_DISCS_HTML,
  ));
