import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { pockets } from './star-pockets-route.mjs';
test('Leni frees both zippers and finds both packed toys through normal entrances', (t) =>
  playStoryEntrances(
    t,
    'star-pockets',
    pockets,
    process.env.INFINITY_GALAXY_POCKETS_HTML,
  ));
