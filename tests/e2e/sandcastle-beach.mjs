import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { castle } from './sandcastle-beach-route.mjs';

test('Tamsin keeps the sand, shape and shell of both towers at the beach', (t) =>
  playStoryEntrances(
    t,
    'sandcastle-beach',
    castle,
    process.env.INFINITY_GALAXY_CASTLE_HTML,
  ));
