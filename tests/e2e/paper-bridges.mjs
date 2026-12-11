import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { paperBridge } from './paper-bridges-route.mjs';
test('Jia folds two paper beams and rolls the garden carts across them', (t) =>
  playStoryEntrances(
    t,
    'paper-bridges',
    paperBridge,
    process.env.INFINITY_GALAXY_PAPER_BRIDGES_HTML,
  ));
