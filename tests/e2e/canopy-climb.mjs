import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { canopy } from './canopy-climb-route.mjs';

test('Esme carries her orchid along her own canopy route from harbour or saved map', (t) =>
  playStoryEntrances(
    t,
    'canopy-climb',
    canopy,
    process.env.INFINITY_GALAXY_CANOPY_HTML,
  ));
