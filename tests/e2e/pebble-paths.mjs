import test from 'node:test';
import assert from 'node:assert/strict';
import {
  firstFrameSamples,
  openAnimatedStory,
} from './first-animation-frame.mjs';
import { playStoryEntrances } from './story-entrances.mjs';
import { pebblePaths } from './pebble-paths-route.mjs';
test('Etta regrades finite gravel to guide both ibex to their flowers', (t) =>
  playStoryEntrances(
    t,
    'pebble-paths',
    pebblePaths,
    process.env.INFINITY_GALAXY_PEBBLE_PATHS_HTML,
  ));

test('the first ibex frame stays inside the recorded walking film', async (t) => {
  const page = await openAnimatedStory(
    t,
    'pebble-paths',
    process.env.INFINITY_GALAXY_PEBBLE_PATHS_HTML,
  );
  const values = await firstFrameSamples(
    page.locator('[data-pebble-action="walk"]'),
    '[data-pebble-root]',
    'data-frame',
    () => page.locator('[data-pebble-root][data-phase="work"]').waitFor(),
  );
  assert.ok(values.some((frame) => frame > 0));
  assert.ok(
    values.every((frame) => frame >= 0),
    values.join(', '),
  );
});
