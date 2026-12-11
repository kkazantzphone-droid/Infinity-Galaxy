import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { hares } from './snow-hares-route.mjs';
test('Alma rolls two growing snow hares from both ordinary story entrances', (t) =>
  playStoryEntrances(
    t,
    'snow-hares',
    hares,
    process.env.INFINITY_GALAXY_HARES_HTML,
  ));
