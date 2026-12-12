import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { snowshoes } from './snowshoe-trail-route.mjs';

test('Lio changes the snowshoes to reach both friends and follow the original footprints', (t) =>
  playStoryEntrances(
    t,
    'snowshoe-trail',
    snowshoes,
    process.env.INFINITY_GALAXY_SNOWSHOES_HTML,
  ));
