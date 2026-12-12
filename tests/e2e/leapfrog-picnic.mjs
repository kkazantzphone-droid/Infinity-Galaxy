import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { leapfrog } from './leapfrog-picnic-route.mjs';

test('Gus jumps both ponds, recovers a dead end and replays his picnic guests', (t) =>
  playStoryEntrances(
    t,
    'leapfrog-picnic',
    leapfrog,
    process.env.INFINITY_GALAXY_LEAPFROG_HTML,
  ));
