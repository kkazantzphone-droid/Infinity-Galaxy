import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { paintedRollers } from './painted-rollers-route.mjs';
test('Neri rolls her two actual coloured rims into personal garden postcards', (t) =>
  playStoryEntrances(
    t,
    'painted-rollers',
    paintedRollers,
    process.env.INFINITY_GALAXY_ROLLERS_HTML,
  ));
