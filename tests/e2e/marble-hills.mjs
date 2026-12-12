import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { marbleHills } from './marble-hills-route.mjs';
test('Yuki rolls two personally shaped hills into their real cups', (t) =>
  playStoryEntrances(
    t,
    'marble-hills',
    marbleHills,
    process.env.INFINITY_GALAXY_HILLS_HTML,
  ));
