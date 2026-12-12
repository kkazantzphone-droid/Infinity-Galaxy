import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { pegKnitCaterpillars } from './peg-knit-caterpillars-route.mjs';
test('Siv knits two coats with linked loops, dresses both caterpillars and stretches their own wool', (t) =>
  playStoryEntrances(
    t,
    'peg-knit-caterpillars',
    pegKnitCaterpillars,
    process.env.INFINITY_GALAXY_PEG_KNIT_CATERPILLARS_HTML,
  ));
