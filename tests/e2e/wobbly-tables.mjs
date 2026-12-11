import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { wobbleTable } from './wobbly-tables-route.mjs';
test('Uma rocks two real garden tables, supports their feet and places her picnic servings', (t) =>
  playStoryEntrances(
    t,
    'wobbly-tables',
    wobbleTable,
    process.env.INFINITY_GALAXY_TABLES_HTML,
  ));
