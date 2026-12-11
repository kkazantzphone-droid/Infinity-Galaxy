import { tabBudget } from './story-keyboard.mjs';
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdtemp, readFile, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const portableGame = new URL(
  '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
  import.meta.url,
);
const launchSelector = '[data-night-story="moon-moth"]:visible';
const homeSelector = '[data-night-home]:visible';

async function choose(target, input) {
  if (input === 'touch') return target.tap();
  if (input === 'keyboard') {
    const keyboard = target.page().keyboard;
    const limit = await tabBudget(target.page());
    for (let steps = 0; steps < limit; steps++) {
      if (
        await target.evaluate((button) => button === document.activeElement)
      ) {
        await keyboard.press('Enter');
        return;
      }
      await keyboard.press('Tab');
    }
    assert.fail('The player could not reach ' + target + ' with Tab.');
  }
  return target.click();
}

async function openGarden(page, input) {
  const launcher = page.locator(launchSelector);
  await launcher.locator('img').evaluate((picture) => picture.decode());
  await choose(launcher, input);
  await page.locator('[data-moth-placed="0"]').waitFor();
  await page.locator('[data-moth-square="2"][data-guide="true"]').waitFor();
}

async function checkTargets(page) {
  const targets = page.locator('[data-moth-square]:visible, ' + homeSelector);
  assert.equal(await targets.count(), 10);
  const clipped = await targets.evaluateAll((items) =>
    items.flatMap((item) => {
      const { left, right, width, height } = item.getBoundingClientRect();
      return left < 0 ||
        right > document.documentElement.clientWidth + 1 ||
        width < 24 ||
        height < 24
        ? [
            {
              label: item.getAttribute('aria-label'),
              left,
              right,
              width,
              height,
            },
          ]
        : [];
    }),
  );
  assert.deepEqual(clipped, []);
}

async function completeGarden(page, input) {
  await openGarden(page, input);
  await checkTargets(page);
  const square = (index) => page.locator('[data-moth-square="' + index + '"]');
  await choose(square(0), input);
  await page.locator('[data-moth-placed="0"]').waitFor();
  await page.locator('[data-moth-square="0"][data-miss="true"]').waitFor();
  await page.locator('[data-moth-square="2"][data-guide="true"]').waitFor();
  for (const [index, placed] of [
    [2, 1],
    [3, 2],
    [7, 3],
  ]) {
    await choose(square(index), input);
    await page.locator('[data-moth-placed="' + placed + '"]').waitFor();
  }
  await page.locator('[data-moth-complete]').waitFor();
  await choose(page.locator(homeSelector), input);
  await page.locator(launchSelector).waitFor();
}

test('Moon Moth is playable offline from a new flight and preserves an existing flight', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'infinity-moth-'));
  const saved = join(directory, 'synthetic-three-beacon.html');
  t.after(async () => {
    await unlink(saved).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    await rmdir(directory);
  });
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
  });
  t.after(() => browser.close());
  const remoteRequests = [];
  const pageErrors = [];
  async function offlinePage(url, narrow) {
    const context = await browser.newContext({
      offline: true,
      reducedMotion: 'reduce',
      hasTouch: true,
      viewport: narrow
        ? { width: 360, height: 740 }
        : { width: 1100, height: 800 },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('request', (request) => {
      if (/^(https?|wss?):/.test(request.url()))
        remoteRequests.push(request.url());
    });
    await page.goto(url);
    return page;
  }
  const start = await offlinePage(portableGame.href, false);
  await start.locator('.portable-language select').selectOption('en-GB');
  await completeGarden(start, 'mouse');
  await start.locator('[data-flight-open]').setInputFiles({
    name: 'synthetic-three-beacons.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(threeBeaconMap),
  });
  await assertThreeBeacons(start);
  const download = start.waitForEvent('download');
  await start.locator('[data-flight-save]').click();
  await (await download).saveAs(saved);
  const original = await readFile(saved);
  await start.context().close();

  for (const [locale, input] of [
    ['el-GR', 'touch'],
    ['de-DE', 'keyboard'],
  ]) {
    await t.test(locale + ' at narrow width with ' + input, async () => {
      const url = pathToFileURL(saved).href;
      const page = await offlinePage(url, true);
      await assertThreeBeacons(page);
      await page.locator('.portable-language select').selectOption(locale);
      await openGarden(page, input);
      await choose(page.locator('[data-moth-square="2"]'), input);
      await page.locator('[data-moth-placed="1"]').waitFor();
      await choose(page.locator(homeSelector), input);
      await assertThreeBeacons(page);
      await openGarden(page, input);
      await choose(page.locator('[data-moth-square="2"]'), input);
      await page.context().close();
      assert.deepEqual(await readFile(saved), original);

      const reopened = await offlinePage(url, true);
      await assertThreeBeacons(reopened);
      await reopened.locator('.portable-language select').selectOption(locale);
      await completeGarden(reopened, input);
      await assertThreeBeacons(reopened);
      assert.equal(
        await reopened.locator('[data-flight-code]').textContent(),
        threeBeaconMap,
      );
      await reopened.context().close();
      assert.deepEqual(await readFile(saved), original);
    });
  }
  assert.deepEqual(pageErrors, []);
  assert.deepEqual(remoteRequests, []);
});
