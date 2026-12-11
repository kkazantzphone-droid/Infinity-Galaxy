import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { fountain } from './lily-fountain-route.mjs';
test('Lulu catches two water arcs in her flowers and replays their actual launches', (t) =>
  playStoryEntrances(
    t,
    'lily-fountain',
    fountain,
    process.env.INFINITY_GALAXY_FOUNTAIN_HTML,
  ));
