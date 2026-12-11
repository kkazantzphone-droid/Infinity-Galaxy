import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  enterTower,
  leaveTower,
  firstCarry,
  finishTower,
  replayTower,
} from './bell-tower-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';
import { testBellCarry } from './bell-tower-carry-route.mjs';

const game = process.env.INFINITY_GALAXY_TOWER_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_TOWER_HTML))
  : new URL(
      '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
      import.meta.url,
    );

async function keyboardPress(control) {
  const page = control.page();
  const limit =
    (await page.locator('button,select,input,[tabindex]').count()) + 4;
  for (let i = 0; i < limit; i++) {
    if (await control.evaluate((el) => el === el.ownerDocument.activeElement)) {
      await page.keyboard.press('Space');
      return;
    }
    await page.keyboard.press('Tab');
  }
  assert.fail('Tab could not reach ' + control);
}

test('the festival bells ring offline from the title and saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-bells-'));
  const saved = join(dir, 'three-beacon-flight.html');
  const screenshots = process.env.INFINITY_GALAXY_TOWER_SCREENSHOTS;
  if (screenshots) await mkdir(screenshots, { recursive: true });
  t.after(async () => {
    await rm(saved, { force: true });
    await rmdir(dir);
  });
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
  });
  t.after(() => browser.close());
  const errors = [];
  const external = [];
  const headings = new Set();
  async function open(url, input) {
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
  const setup = await open(game, 'mouse');
  await setup.locator('[data-flight-open]').setInputFiles({
    name: 'synthetic-map.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(threeBeaconMap),
  });
  await assertThreeBeacons(setup);
  const download = setup.waitForEvent('download');
  await setup.locator('[data-flight-save]').click();
  await (await download).saveAs(saved);
  await setup.context().close();
  const original = await readFile(saved);
  for (const [locale, input] of [
    ['el-GR', 'touch'],
    ['de-DE', 'keyboard'],
    ['en-GB', 'mouse'],
  ]) {
    const press =
      input === 'touch'
        ? (el) => el.tap()
        : input === 'keyboard'
          ? keyboardPress
          : (el) => el.click();
    for (const [route, url] of [
      ['harbour', game],
      ['saved map', pathToFileURL(saved)],
    ]) {
      await t.test(`${route} · ${locale} · ${input}`, async () => {
        let page = await open(url, input);
        const manualMotionOff = route === 'saved map' && input === 'mouse';
        async function enter() {
          if (route === 'saved map') await assertThreeBeacons(page);
          await page.locator('.portable-language select').selectOption(locale);
          if (manualMotionOff) {
            const toggle = page.locator('.galaxy-motion-toggle');
            if ((await toggle.getAttribute('aria-pressed')) === 'true')
              await toggle.click();
            assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
          }
          await enterTower(page, press);
          assert.equal(
            await page.locator('[data-bell-tower]').getAttribute('lang'),
            locale,
          );
          headings.add(
            await page
              .locator('[data-bell-tower]')
              .getByRole('heading', { level: 2 })
              .innerText(),
          );
        }
        try {
          await enter();
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-bell-tower]')
              .screenshot({ path: join(screenshots, 'first.png') });
          }
          if (input === 'keyboard') await firstCarry(page, press);
          else await testBellCarry(page, input, press);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-bell-tower]')
              .screenshot({ path: join(screenshots, 'middle.png') });
          }
          await leaveTower(page, press);
          await enter();
          await firstCarry(page, press);
          await page.context().close();
          page = await open(url, input);
          await enter();
          await firstCarry(page, press);
          await finishTower(page, press, route === 'saved map');
          const animation =
            input === 'keyboard' || manualMotionOff ? 'none' : 'mallow-ring';
          assert.deepEqual(
            await page
              .locator('.mallow-music span')
              .evaluateAll((stamps) =>
                stamps.map(
                  (stamp) => window.getComputedStyle(stamp).animationName,
                ),
              ),
            [animation, animation, animation],
          );
          if (screenshots) {
            await page.locator('[data-bell-tower]').screenshot({
              path: join(
                screenshots,
                `${locale}-${route.replace(' ', '-')}-ending.png`,
              ),
              animations: 'disabled',
            });
          }
          await replayTower(page, press);
          await leaveTower(page, press);
          if (route === 'saved map') await assertThreeBeacons(page);
          assert.equal(
            await page.locator('[data-flight-code]').textContent(),
            route === 'saved map' ? threeBeaconMap : 'IG1-H-0-D',
          );
          assert.ok(original.equals(await readFile(saved)));
        } finally {
          await page.context().close();
        }
      });
    }
  }
  assert.equal(headings.size, 3);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
});
