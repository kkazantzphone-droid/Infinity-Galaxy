import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { tiles } from './tumbling-tiles-route.mjs';

test('Poppy keeps and replays the two tile chains the child arranged', (t) =>
  playStoryEntrances(
    t,
    'tumbling-tiles',
    tiles,
    process.env.INFINITY_GALAXY_TILES_HTML,
  ));
