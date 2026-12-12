import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { chromium } from 'playwright-core';
import { threeBeaconMap, assertThreeBeacons } from './gulls-side-trip.mjs';
import { playWindPost } from './wind-post-route.mjs';

const game = new URL(
  '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
  import.meta.url,
);
test('Wind Post carries flags from both ordinary entries', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'wind-post-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const browser = await chromium.launch(
    process.env.CHROME_BIN
      ? { executablePath: process.env.CHROME_BIN }
      : { channel: 'chrome' },
  );
  t.after(() => browser.close());
  const fixture = await browser.newPage();
  await fixture.goto(game.href);
  await fixture.locator('[data-flight-open]').setInputFiles({
    name: 'synthetic.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(threeBeaconMap),
  });
  await assertThreeBeacons(fixture);
  const download = fixture.waitForEvent('download');
  await fixture.locator('[data-flight-save]').click();
  const saved = join(dir, 'saved.html');
  await (await download).saveAs(saved);
  const bytes = await readFile(saved);
  await fixture.close();
  for (const [locale, input, width] of [
    ['en-GB', 'mouse', 1024],
    ['el-GR', 'touch', 360],
    ['de-DE', 'keyboard', 320],
  ]) {
    for (const entry of ['harbour', 'map'])
      await t.test(locale + ' ' + entry, async () => {
        const errors = [];
        const url = entry === 'map' ? pathToFileURL(saved) : game;
        async function open() {
          const context = await browser.newContext({
            offline: true,
            hasTouch: input === 'touch',
            viewport: { width, height: 740 },
            reducedMotion: 'reduce',
          });
          const page = await context.newPage();
          page.setDefaultTimeout(7500);
          page.on('pageerror', (e) => errors.push(e.message));
          page.on('request', (req) => {
            if (/^(https?|wss?):/i.test(req.url())) errors.push(req.url());
          });
          await page.goto(url.href);
          await page.locator('.portable-language select').selectOption(locale);
          return page;
        }
        async function press(el) {
          if (input === 'mouse') return el.click();
          if (input === 'touch') return el.tap();
          for (let i = 0; i < 200; i++) {
            if (await el.evaluate((node) => node === document.activeElement))
              return el.page().keyboard.press('Space');
            await el.page().keyboard.press('Tab');
          }
          assert.fail('Keyboard could not reach ' + el);
        }
        let page = await open();
        const card = () =>
          page.locator('[data-night-story="wind-post"]:visible');
        const action = (name) => page.locator('[data-wind="' + name + '"]');
        const enter = async () => {
          await press(card());
          await page.locator('.wind-post').waitFor();
        };
        const home = async () => {
          await press(action('home'));
          await page.locator('dialog[open]').waitFor({ state: 'hidden' });
          assert.ok(
            await card().evaluate((el) => el === document.activeElement),
          );
        };
        try {
          await enter();
          await press(action('up'));
          await home();
          await enter();
          await press(action('up'));
          await page.context().close();
          page = await open();
          await enter();
          assert.equal(
            await page.locator('.wind-post').getAttribute('data-high'),
            'false',
          );
          assert.ok(
            await page
              .locator('.wind-post')
              .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
          );
          assert.ok(
            await page
              .locator('dialog[open]')
              .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
            'The complete stage fits the dialog',
          );
          if (process.env.WIND_PROOF)
            await page.locator('.wind-post').screenshot({
              path: join(
                process.env.WIND_PROOF,
                locale + '-' + entry + '-start.png',
              ),
            });
          await playWindPost(page, press);
          if (input === 'keyboard')
            assert.equal(
              await page.locator('[data-wind]:focus').getAttribute('data-wind'),
              'replay',
            );
          if (process.env.WIND_PROOF)
            await page.locator('.wind-post').screenshot({
              path: join(
                process.env.WIND_PROOF,
                locale + '-' + entry + '-end.png',
              ),
            });
          await press(action('replay'));
          if (input === 'keyboard')
            assert.equal(
              await page.locator('[data-wind]:focus').getAttribute('data-wind'),
              'up',
            );
          assert.equal(
            await page.locator('.wind-post').getAttribute('data-delivered'),
            '0',
          );
          await home();
          if (entry === 'map') await assertThreeBeacons(page);
          assert.equal(
            await page.locator('[data-flight-code]').textContent(),
            entry === 'map' ? threeBeaconMap : 'IG1-H-0-D',
          );
          assert.deepEqual(errors, []);
        } finally {
          await page.context().close();
        }
      });
  }
  assert.ok(bytes.equals(await readFile(saved)));
});
