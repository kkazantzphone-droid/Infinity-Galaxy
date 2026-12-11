import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { crumbs } from './crumb-trail-route.mjs';
test('Mina rubs and wipes real fork scents and the ants replay both crumb trails at the picnic', (t) =>
  playStoryEntrances(
    t,
    'crumb-trail',
    crumbs,
    process.env.INFINITY_GALAXY_CRUMB_HTML,
  ));
