import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { tops } from './spinning-tops-route.mjs';
test('Suki’s weighted tops spin from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'spinning-tops',
    tops,
    process.env.INFINITY_GALAXY_TOPS_HTML,
  ));
