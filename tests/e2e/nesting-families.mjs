import test from 'node:test';
import { nestingFamilies } from './nesting-families-route.mjs';
import { playStoryEntrances } from './story-entrances.mjs';

test('Lisbeth opens two nested families and keeps their fitted shells', (t) =>
  playStoryEntrances(
    t,
    'nesting-families',
    nestingFamilies,
    process.env.INFINITY_GALAXY_NESTING_FAMILIES_HTML,
  ));
