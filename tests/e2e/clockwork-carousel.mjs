import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';
import { carousel } from './clockwork-carousel-route.mjs';

const game = process.env.INFINITY_GALAXY_CAROUSEL_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_CAROUSEL_HTML))
  : new URL(
      '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
      import.meta.url,
    );
const card = (page) =>
  page.locator('[data-night-story="clockwork-carousel"]:visible');
async function enter(page, press) {
  await card(page)
    .locator('img')
    .evaluate((img) => img.decode());
  await press(card(page));
  await carousel.start(page);
}
async function returnHome(page, press) {
  await press(page.locator(carousel.home));
  await page.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(page).evaluate((el) => el === document.activeElement));
}
async function play(page, press) {
  await carousel.wrong(page, press);
  await carousel.first(page, press);
  await carousel.finish(page, press);
}
test('Clockwork Carousel is playable from the harbour and the saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-carousel-'));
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
  await mouse(harbour.locator(carousel.replay));
  await carousel.start(harbour);
  await carousel.wrong(harbour, mouse);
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
            ? carousel.keyboardPress
            : mouse;
      let page = await offlineFile(pathToFileURL(saved), input);
      async function fromMap() {
        await assertThreeBeacons(page);
        await page.locator('.portable-language select').selectOption(locale);
        await enter(page, press);
        const content = page.locator(carousel.root);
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
        await carousel.first(page, press);
        await returnHome(page, press);
        await fromMap();
        await carousel.first(page, press);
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
  await t.test(
    'Tab keeps the next gear focused after a passenger boards',
    async () => {
      const page = await offlineFile(pathToFileURL(saved), 'keyboard');
      const press = carousel.keyboardPress;
      const hasFocus = (control) =>
        control.evaluate((element) => element === document.activeElement);
      try {
        await page.locator('.portable-language select').selectOption('de-DE');
        await enter(page, press);
        await press(page.locator('button[data-carousel-pair="slow"]'));
        await press(page.locator('button[data-carousel-rider="dolphin"]'));
        await press(page.locator('button[data-carousel-action="turn"]'));
        const board = page.locator('button[data-carousel-action="board"]');
        assert.ok(await hasFocus(board));

        // Separate two genuine keystrokes by a rendering frame.
        const time = new Date('2026-01-01T12:00:00Z');
        await page.clock.install({ time });
        await page.clock.pauseAt(new Date(time.getTime() + 1000));
        await page.keyboard.press('Enter');
        assert.ok(
          await hasFocus(page.locator('button[data-carousel-pair="slow"]')),
        );
        await page.keyboard.press('Tab');
        const reef = page.locator('button[data-carousel-pair="reef"]');
        assert.ok(await hasFocus(reef));
        await page.clock.runFor(32);
        assert.ok(
          await hasFocus(reef),
          'the child’s selected gear keeps focus',
        );
        await page.keyboard.press('Enter');
        assert.equal(
          await page
            .locator('[data-carousel-rig="seahorse"]')
            .getAttribute('data-carousel-pair'),
          'reef',
        );
      } finally {
        await page.context().close();
      }
    },
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
});
