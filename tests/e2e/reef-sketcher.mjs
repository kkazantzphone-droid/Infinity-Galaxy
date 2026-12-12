import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { sketcher } from './reef-sketcher-route.mjs';
test('Reef Sketcher is playable from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'reef-sketcher',
    sketcher,
    process.env.INFINITY_GALAXY_SKETCH_HTML,
  ));
