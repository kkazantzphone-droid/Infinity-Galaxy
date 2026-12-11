import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { confetti } from './confetti-parade-route.mjs';
test('Nori rubs a balloon, lifts and releases real paper, and raises two decorated parade flags', (t) =>
  playStoryEntrances(
    t,
    'confetti-parade',
    confetti,
    process.env.INFINITY_GALAXY_CONFETTI_HTML,
  ));
