import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { glider } from './glider-fair-route.mjs';
test('Glider Fair is playable from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'glider-fair',
    glider,
    process.env.INFINITY_GALAXY_GLIDER_HTML,
  ));
