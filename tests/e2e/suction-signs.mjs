import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { suctionSigns } from './suction-signs-route.mjs';

test('Bodil lifts painted tiles with a suction cup and keeps both signs', (t) =>
  playStoryEntrances(
    t,
    'suction-signs',
    suctionSigns,
    process.env.INFINITY_GALAXY_SUCTION_SIGNS_HTML,
  ));
