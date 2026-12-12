import { tabBudget } from './story-keyboard.mjs';
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdtemp, readFile, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { playFireflyChoir } from './choir-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = new URL(
  '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
  import.meta.url,
);
const invite = '[data-night-story="firefly-choir"]:visible';
const stage = '[data-firefly-choir]';

test('the offline Firefly Bell Choir plays without sound and preserves an unfinished saved flight', async (t) => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
  });
  t.after(() => browser.close());
  const directory = await mkdtemp(join(tmpdir(), 'ig-choir-'));
  const saved = join(directory, 'synthetic-flight.html');
  t.after(async () => {
    await unlink(saved).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    await rmdir(directory);
  });
  const errors = [];
  const network = [];
  const context = await browser.newContext({ offline: true });
  const setup = await context.newPage();
  await setup.goto(game.href);
  await setup.locator('[data-flight-open]').setInputFiles({
    name: 'synthetic-map.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(threeBeaconMap),
  });
  await assertThreeBeacons(setup);
  const download = setup.waitForEvent('download');
  await setup.locator('[data-flight-save]').click();
  await (await download).saveAs(saved);
  await context.close();
  const original = await readFile(saved);
  for (const [locale, input] of [
    ['el-GR', 'touch'],
    ['en-GB', 'mouse'],
    ['de-DE', 'keyboard'],
  ]) {
    await t.test(locale + ' / ' + input, async () => {
      const visit = await browser.newContext({
        offline: true,
        hasTouch: input === 'touch',
        reducedMotion: 'reduce',
        viewport: { width: input === 'mouse' ? 1000 : 360, height: 760 },
      });
      try {
        const page = await visit.newPage();
        page.setDefaultTimeout(7500);
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('request', (request) => {
          if (/^(https?|wss?):/.test(request.url()))
            network.push(request.url());
        });
        const press = async (target) => {
          if (input === 'touch') return target.tap();
          if (input === 'keyboard') {
            const limit = await tabBudget(page);
            for (let steps = 0; steps < limit; steps++) {
              if (
                await target.evaluate(
                  (button) => button === document.activeElement,
                )
              ) {
                await page.keyboard.press('Enter');
                return;
              }
              await page.keyboard.press('Tab');
            }
            assert.fail('control unreachable with Tab: ' + target);
          }
          return target.click();
        };
        const url = pathToFileURL(saved).href;
        await page.goto(url);
        await assertThreeBeacons(page);
        await page.getByRole('combobox').selectOption(locale);
        const launcher = page.locator(invite);
        await launcher.locator('img').evaluate((picture) => picture.decode());
        await press(launcher);
        await press(page.locator('[data-choir-bell="star"]'));
        await page.locator('[data-choir-round="2"]').waitFor();
        await press(page.locator('[data-choir-home]'));
        await assertThreeBeacons(page);
        await press(launcher);
        await press(page.locator('[data-choir-bell="star"]'));
        await page.reload();
        await assertThreeBeacons(page);
        await page.getByRole('combobox').selectOption(locale);
        await press(launcher);
        assert.ok(
          await page
            .locator(stage)
            .evaluate((board) => board.scrollWidth <= board.clientWidth + 1),
        );
        await playFireflyChoir(page, input);
        await press(page.locator('[data-choir-home]'));
        await assertThreeBeacons(page);
        assert.equal(
          await page.locator('[data-flight-code]').textContent(),
          threeBeaconMap,
        );
        assert.deepEqual(await readFile(saved), original);
      } finally {
        await visit.close();
      }
    });
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(network, []);
});
