import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { leaf } from './leaf-rubbings-route.mjs';

test('Iris keeps two original leaf rubbings from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'leaf-rubbings',
    leaf,
    process.env.INFINITY_GALAXY_LEAF_HTML,
  ));
