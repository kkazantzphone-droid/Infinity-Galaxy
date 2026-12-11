import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { pendulum } from './sand-pendulum-route.mjs';

test('Tavi hangs two sand drawings from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'sand-pendulum',
    pendulum,
    process.env.INFINITY_GALAXY_PENDULUM_HTML,
  ));
