import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { tinCan } from './tin-can-walk-route.mjs';
test('Kiki leans, lifts a light can and leaves her own trail through two gardens', (t) =>
  playStoryEntrances(
    t,
    'tin-can-walk',
    tinCan,
    process.env.INFINITY_GALAXY_TIN_CAN_WALK_HTML,
  ));
