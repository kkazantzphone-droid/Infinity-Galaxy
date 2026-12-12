import test from 'node:test';
import assert from 'node:assert/strict';
import {
  firstFrameSamples,
  openAnimatedStory,
} from './first-animation-frame.mjs';
import { dancingSeeds } from './dancing-seeds-route.mjs';
import { playStoryEntrances } from './story-entrances.mjs';

test('Pico makes two quiet seed patterns and replays their original movements', (t) =>
  playStoryEntrances(
    t,
    'dancing-seeds',
    dancingSeeds,
    process.env.INFINITY_GALAXY_DANCING_SEEDS_HTML,
  ));

test('a late first buzz frame keeps the grain on its current side of the pattern', async (t) => {
  const page = await openAnimatedStory(
    t,
    'dancing-seeds',
    process.env.INFINITY_GALAXY_DANCING_SEEDS_HTML,
  );
  const buzz = page.locator('[data-seed-action="buzz"]');
  const stopped = () =>
    page.locator('[data-seed-root][data-buzzing="false"]').waitFor();
  await page.locator('[data-seed-action="up"]').click();
  await buzz.click();
  await stopped();
  const positions = await firstFrameSamples(
    buzz,
    '[data-seed-grain="0"]',
    'data-v',
    stopped,
  );
  assert.ok(positions.length > 2);
  assert.ok(
    positions.every((v, i) => !i || v < positions[i - 1]),
    positions.join(', '),
  );
});
