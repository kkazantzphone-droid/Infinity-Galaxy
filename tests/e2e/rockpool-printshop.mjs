import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { printshop } from './rockpool-printshop-route.mjs';
test('Rockpool Printshop hangs a handmade relief print from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'rockpool-printshop',
    printshop,
    process.env.INFINITY_GALAXY_PRINT_HTML,
  ));
