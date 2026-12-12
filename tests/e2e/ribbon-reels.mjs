import test from 'node:test';
import assert from 'node:assert/strict';
import { playStoryEntrances } from './story-entrances.mjs';
import { ribbonReels } from './ribbon-reels-route.mjs';
async function touchWood(p, f, observe) {
  const cue = p.locator('[data-reel-cue]');
  await cue.scrollIntoViewIfNeeded();
  const xy = await cue.evaluate((e) => {
    const q = e.getPointAtLength(0).matrixTransform(e.getScreenCTM());
    return {
      x: q.x,
      y: q.y,
      grip: document.elementFromPoint(q.x, q.y)?.getAttribute('data-reel-grip'),
    };
  });
  assert.equal(xy.grip, 'handle');
  if (await p.evaluate(() => navigator.maxTouchPoints > 0))
    await p.touchscreen.tap(xy.x, xy.y);
  else await p.mouse.click(xy.x, xy.y);
  await p
    .locator('[data-reel-story][data-reel-count="1"][data-reel-busy="false"]')
    .waitFor();
  assert.ok(
    +(await p.locator('[data-reel-wheel]').getAttribute('data-x')) > 198,
  );
  await f(p.locator('[data-reel-action="undo"]'));
  await ribbonReels.wrong(p, f, observe);
}
test('Vigga steers two printed ribbon reels with a low or high real pull', (t) =>
  playStoryEntrances(
    t,
    'ribbon-reels',
    { ...ribbonReels, wrong: touchWood },
    process.env.INFINITY_GALAXY_RIBBON_REELS_HTML,
  ));
