import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { peekaboo } from './peekaboo-picnic-route.mjs';

test('Posy follows each hidden guest through both real cup exchanges', (t) =>
  playStoryEntrances(
    t,
    'peekaboo-picnic',
    peekaboo,
    process.env.INFINITY_GALAXY_PEEKABOO_HTML,
  ));
