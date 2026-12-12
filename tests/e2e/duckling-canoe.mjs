import test from 'node:test';
import assert from 'node:assert/strict';
import {
  firstFrameSamples,
  openAnimatedStory,
} from './first-animation-frame.mjs';
import { playStoryEntrances } from './story-entrances.mjs';
import { canoe } from './duckling-canoe-route.mjs';
test('Moss paddles to both ducklings and their twilight family follows the same wake', (t) =>
  playStoryEntrances(
    t,
    'duckling-canoe',
    canoe,
    process.env.INFINITY_GALAXY_CANOE_HTML,
  ));

test('a late first canoe frame continues from the last paddle stroke', async (t) => {
  const page = await openAnimatedStory(
    t,
    'duckling-canoe',
    process.env.INFINITY_GALAXY_CANOE_HTML,
  );
  const stopped = () => page.locator('[data-canoe-moving="false"]').waitFor();
  await page.locator('[data-canoe-action="right"]').click();
  await stopped();
  const frames = await firstFrameSamples(
    page.locator('[data-canoe-action="both"]'),
    '[data-duckling-canoe]',
    'data-canoe-cursor',
    stopped,
  );
  assert.equal(frames[0], 12);
  assert.equal(frames.at(-1), 28);
  assert.ok(
    frames.every((v, i) => !i || v > frames[i - 1]),
    frames.join(', '),
  );
});
