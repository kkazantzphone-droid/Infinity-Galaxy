import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  activate,
  brushPebble,
  fossilAction,
  freshBeach,
  openShore,
  uncover,
} from './fossil-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = process.env.INFINITY_GALAXY_FOSSIL_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_FOSSIL_HTML))
  : new URL(
      '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
      import.meta.url,
    );
const card = (page) =>
  page.locator('[data-night-story="fossil-beach"]:visible');

async function enter(page, input) {
  await card(page)
    .locator('img')
    .evaluate((img) => img.decode());
  await activate(card(page), input);
  await freshBeach(page);
}
async function returnHome(page, input) {
  await activate(fossilAction(page, 'home'), input);
  await page.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(page).evaluate((el) => el === document.activeElement));
}
async function findBoth(page, input) {
  const first = input === 'touch' ? 'fern' : 'ammonite';
  await brushPebble(page, input);
  await uncover(page, input, first);
  await brushPebble(page, input);
  await uncover(page, input, first === 'ammonite' ? 'fern' : 'ammonite');
  if (input === 'touch') {
    const shore = fossilAction(page, 'shore');
    const client = await page.context().newCDPSession(page);
    const box = await shore.boundingBox();
    assert.ok(box);
    const middle = [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }];
    const touch = (type, touchPoints) =>
      client.send('Input.dispatchTouchEvent', { type, touchPoints });
    await touch('touchStart', middle);
    await touch('touchCancel', []);
    await touch('touchStart', middle);
    await touch('touchMove', [{ x: box.x - 3, y: middle[0].y }]);
    await touch('touchEnd', []);
    await client.detach();
    assert.equal(await page.locator('[data-fossil-phase="ready"]').count(), 1);
    // Chrome can omit the compatibility click immediately after a brushing gesture.
    await shore.evaluate((button) => {
      button.addEventListener('click', (event) => event.stopPropagation(), {
        once: true,
      });
    });
  }
  await openShore(page, input);
}

test('Bramble’s two fossil finds can be brushed from the harbour and the saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-fossil-beach-'));
  const saved = join(dir, 'three-beacon-flight.html');
  t.after(async () => {
    await rm(saved, { force: true });
    await rmdir(dir);
  });
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
  });
  t.after(() => browser.close());
  const errors = [],
    external = [];
  async function offlineFile(url, input) {
    const context = await browser.newContext({
      offline: true,
      reducedMotion: input === 'keyboard' ? 'reduce' : 'no-preference',
      hasTouch: input === 'touch',
      viewport: {
        width: input === 'keyboard' ? 320 : input === 'touch' ? 360 : 1100,
        height: 740,
      },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('request', (req) => {
      if (/^(https?|wss?):/i.test(req.url())) external.push(req.url());
    });
    await page.goto(url.href);
    return page;
  }
  const harbour = await offlineFile(game, 'mouse');
  await enter(harbour, 'mouse');
  await findBoth(harbour, 'mouse');
  await fossilAction(harbour, 'replay').click();
  await freshBeach(harbour);
  await returnHome(harbour, 'mouse');
  assert.equal(
    await harbour.locator('[data-flight-code]').textContent(),
    'IG1-H-0-D',
  );
  // Create the synthetic saved HTML through the player's usual download.
  await harbour.locator('[data-flight-open]').setInputFiles({
    name: 'synthetic-map.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(threeBeaconMap),
  });
  await assertThreeBeacons(harbour);
  const download = harbour.waitForEvent('download');
  await harbour.locator('[data-flight-save]').click();
  await (await download).saveAs(saved);
  await harbour.context().close();
  const bytes = await readFile(saved);
  const titles = new Set();
  for (const [locale, input] of [
    ['el-GR', 'touch'],
    ['de-DE', 'keyboard'],
    ['en-GB', 'mouse'],
  ]) {
    await t.test(locale + ' / ' + input, async () => {
      let page = await offlineFile(pathToFileURL(saved), input);
      async function fromMap() {
        await assertThreeBeacons(page);
        await page.locator('.portable-language select').selectOption(locale);
        await enter(page, input);
        const board = page.locator('[data-fossil-beach]');
        assert.equal(await board.getAttribute('lang'), locale);
        titles.add(await board.getByRole('heading', { level: 2 }).innerText());
        assert.ok(
          await board.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        );
      }
      try {
        await fromMap();
        await uncover(page, input, 'fern');
        await returnHome(page, input);
        await assertThreeBeacons(page);
        await fromMap();
        await uncover(page, input, 'ammonite');
        await page.context().close();
        page = await offlineFile(pathToFileURL(saved), input);
        await fromMap();
        await findBoth(page, input);
        await returnHome(page, input);
        await assertThreeBeacons(page);
        assert.equal(
          await page.locator('[data-flight-code]').textContent(),
          threeBeaconMap,
        );
        assert.ok(
          bytes.equals(await readFile(saved)),
          'The downloaded story should remain byte-identical.',
        );
      } finally {
        await page.context().close();
      }
    });
  }
  assert.equal(titles.size, 3);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
});
