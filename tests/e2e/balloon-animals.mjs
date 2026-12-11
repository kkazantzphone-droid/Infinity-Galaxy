import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { balloon } from './balloon-animals-route.mjs';
test('Pipkin pinches, folds and locks a pair of individually sized balloon puppets', (t) =>
  playStoryEntrances(
    t,
    'balloon-animals',
    balloon,
    process.env.INFINITY_GALAXY_BALLOON_HTML,
  ));
