import test from 'node:test';
import { pictureLadder } from './tumbling-picture-ladder-route.mjs';
import { playStoryEntrances } from './story-entrances.mjs';

test('Rikke catches and keeps two arrangements of the picture ladder', (t) =>
  playStoryEntrances(
    t,
    'tumbling-picture-ladder',
    pictureLadder,
    process.env.INFINITY_GALAXY_PICTURE_LADDER_HTML,
  ));
