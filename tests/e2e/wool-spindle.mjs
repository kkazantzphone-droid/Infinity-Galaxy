import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { spindle } from './wool-spindle-route.mjs';
test('Tula twists and plies two personal wool tassels for the fair', (t) =>
  playStoryEntrances(
    t,
    'wool-spindle',
    spindle,
    process.env.INFINITY_GALAXY_SPINDLE_HTML,
  ));
