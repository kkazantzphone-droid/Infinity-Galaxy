import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { kaleidoscope } from './glass-kaleidoscope-route.mjs';
test('Inez mirrors the real painted glass pieces in a brass kaleidoscope', (t) =>
  playStoryEntrances(
    t,
    'glass-kaleidoscope',
    kaleidoscope,
    process.env.INFINITY_GALAXY_KALEIDOSCOPE_HTML,
  ));
