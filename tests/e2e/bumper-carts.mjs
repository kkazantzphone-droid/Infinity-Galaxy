import test from 'node:test';
import assert from 'node:assert/strict';
import {
  firstFrameSamples,
  openAnimatedStory,
} from './first-animation-frame.mjs';
import { playStoryEntrances } from './story-entrances.mjs';
import { bumperCarts } from './bumper-carts-route.mjs';
test('Beni bumps and couples two loaded flower carts and replays their actual stops', (t) =>
  playStoryEntrances(
    t,
    'bumper-carts',
    bumperCarts,
    process.env.INFINITY_GALAXY_BUMPER_CARTS_HTML,
  ));

test('the first cart frame cannot unwind the spring beyond its starting length', async (t) => {
  const page = await openAnimatedStory(
    t,
    'bumper-carts',
    process.env.INFINITY_GALAXY_BUMPER_CARTS_HTML,
  );
  const values = await firstFrameSamples(
    page.locator('[data-bumper-action="launch"]'),
    '[data-bumper-story]',
    'data-bumper-time',
    () => page.locator('[data-bumper-time="1"]').waitFor(),
  );
  assert.ok(values.some((t) => t > 0 && t < 1));
  assert.ok(
    values.every((t) => t >= 0 && t <= 1),
    values.join(', '),
  );
});
