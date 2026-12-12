import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { parachutes } from './parcel-parachutes-route.mjs';

test('Zoya delivers both parcels and replays their original parachute flights', (t) =>
  playStoryEntrances(
    t,
    'parcel-parachutes',
    parachutes,
    process.env.INFINITY_GALAXY_PARACHUTES_HTML,
  ));
