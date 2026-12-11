import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { compass } from './compass-meadow-route.mjs';

test('Fenn’s magnet guides both beetles from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'compass-meadow',
    compass,
    process.env.INFINITY_GALAXY_COMPASS_HTML,
  ));
