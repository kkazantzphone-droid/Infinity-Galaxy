import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { whiskerTunnel } from './whisker-tunnel-route.mjs';
test('Tove feels both reed walls and lights her two personally explored lantern maps', (t) =>
  playStoryEntrances(
    t,
    'whisker-tunnel',
    whiskerTunnel,
    process.env.INFINITY_GALAXY_WHISKERS_HTML,
  ));
