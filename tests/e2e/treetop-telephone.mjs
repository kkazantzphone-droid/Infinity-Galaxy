import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { telephone } from './treetop-telephone-route.mjs';

test('Pax rings both treetop neighbours and keeps the two working lines and patterns', (t) =>
  playStoryEntrances(
    t,
    'treetop-telephone',
    telephone,
    process.env.INFINITY_GALAXY_TELEPHONE_HTML,
  ));
