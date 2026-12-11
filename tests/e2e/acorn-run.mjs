import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { acorn } from './acorn-run-route.mjs';

test('Otis delivers the two acorns from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'acorn-run',
    acorn,
    process.env.INFINITY_GALAXY_ACORN_HTML,
  ));
