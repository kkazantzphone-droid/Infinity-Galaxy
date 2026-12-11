import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';
import { planetarium } from './pocket-planetarium-route.mjs';

const game = process.env.INFINITY_GALAXY_PLANETARIUM_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_PLANETARIUM_HTML))
  : new URL(
      '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
      import.meta.url,
    );
const card = (page) =>
  page.locator('[data-night-story="pocket-planetarium"]:visible');
async function enter(page, press) {
  await card(page)
    .locator('img')
    .evaluate((img) => img.decode());
  await press(card(page));
  await planetarium.start(page);
}
async function returnHome(page, press) {
  await press(page.locator(planetarium.home));
  await page.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(page).evaluate((el) => el === document.activeElement));
}
async function play(page, press) {
  await planetarium.wrong(page, press);
  await planetarium.first(page, press);
  await planetarium.finish(page, press);
}
test('Pocket Planetarium is playable from the harbour and the saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-planetarium-'));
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
      hasTouch: input === 'touch',
      reducedMotion: input === 'keyboard' ? 'reduce' : 'no-preference',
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
  const mouse = (control) => control.click();
  const harbour = await offlineFile(game, 'mouse');
  await enter(harbour, mouse);
  await play(harbour, mouse);
  await mouse(harbour.locator(planetarium.replay));
  await planetarium.start(harbour);
  await planetarium.wrong(harbour, mouse);
  await returnHome(harbour, mouse);
  assert.equal(
    await harbour.locator('[data-flight-code]').textContent(),
    'IG1-H-0-D',
  );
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
  const original = await readFile(saved);
  const titles = new Set();
  for (const [locale, input] of [
    ['el-GR', 'touch'],
    ['de-DE', 'touch'],
    ['de-DE', 'keyboard'],
    ['en-GB', 'mouse'],
  ]) {
    await t.test(locale + ' / ' + input, async () => {
      const press =
        input === 'touch'
          ? (control) => control.tap()
          : input === 'keyboard'
            ? planetarium.keyboardPress
            : mouse;
      let page = await offlineFile(pathToFileURL(saved), input);
      async function fromMap() {
        await assertThreeBeacons(page);
        await page.locator('.portable-language select').selectOption(locale);
        await enter(page, press);
        const content = page.locator(planetarium.root);
        assert.equal(
          await content.evaluate((el) => el.closest('[lang]')?.lang),
          locale,
        );
        titles.add(
          await content.getByRole('heading', { level: 2 }).innerText(),
        );
        assert.ok(
          await content.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        );
      }
      try {
        await fromMap();
        await planetarium.first(page, press);
        await returnHome(page, press);
        await fromMap();
        await planetarium.first(page, press);
        await page.context().close();
        page = await offlineFile(pathToFileURL(saved), input);
        await fromMap();
        await play(page, press);
        await returnHome(page, press);
        await assertThreeBeacons(page);
        assert.equal(
          await page.locator('[data-flight-code]').textContent(),
          threeBeaconMap,
        );
        assert.ok(original.equals(await readFile(saved)));
      } finally {
        await page.context().close();
      }
    });
  }
  assert.equal(titles.size, 3);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
});
