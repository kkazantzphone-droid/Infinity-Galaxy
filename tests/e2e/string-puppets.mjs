import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { puppetDance } from './string-puppets-route.mjs';
test('Nico ties and lifts two wooden puppets and plays back both personal dances', (t) =>
  playStoryEntrances(
    t,
    'string-puppets',
    puppetDance,
    process.env.INFINITY_GALAXY_STRING_PUPPETS_HTML,
  ));
