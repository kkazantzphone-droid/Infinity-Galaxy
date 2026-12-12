import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { firstFrameSamples } from './first-animation-frame.mjs';
import { playStoryEntrances } from './story-entrances.mjs';
import { paintedRollers } from './painted-rollers-route.mjs';
test('Neri rolls her two actual coloured rims into personal garden postcards', (t) =>
  playStoryEntrances(
    t,
    'painted-rollers',
    paintedRollers,
    process.env.INFINITY_GALAXY_ROLLERS_HTML,
  ));

test('a late first roller frame starts at the last deposited prints', async (t) => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
  });
  t.after(() => browser.close());
  const page = await browser.newPage({
    offline: true,
    reducedMotion: 'no-preference',
  });
  const game = process.env.INFINITY_GALAXY_ROLLERS_HTML
    ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_ROLLERS_HTML))
    : new URL(
        '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
        import.meta.url,
      );
  await page.goto(game.href);
  await page.locator('[data-night-story="painted-rollers"]:visible').click();
  const push = page.locator('[data-roller-action="forward"]');
  const settled = () =>
    page.locator('[data-roller-root][data-busy="false"]').waitFor();
  await push.click();
  await settled();
  const x = await firstFrameSamples(
    push,
    '[data-roller-machine]',
    'data-x',
    settled,
  );
  assert.equal(x[0], 200);
  assert.equal(x.at(-1), 224);
  assert.ok(x.length > 2);
  assert.ok(
    x.every((v, i) => !i || v > x[i - 1]),
    'Painted roller x: ' + x.join(', '),
  );
});
