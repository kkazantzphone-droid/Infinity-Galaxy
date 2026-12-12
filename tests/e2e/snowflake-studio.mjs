import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  enterSnow,
  leaveSnow,
  firstPunch,
  finishSnow,
  replaySnow,
} from './snowflake-studio-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';
import { keyboardPress as tabEnter } from './story-keyboard.mjs';

const game = process.env.INFINITY_GALAXY_SNOW_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_SNOW_HTML))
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

async function checkStageFocus(page) {
  const first = page.locator('[data-punch="80-0"]');
  const second = page.locator('[data-punch="80-15"]');
  const unfold = page.locator('[data-unfold]');
  const refold = page.locator('[data-refold]');
  const hang = page.locator('[data-hang]');
  const replay = page.locator('[data-wren-replay]');
  const focused = async (control) =>
    assert.ok(
      await control.evaluate((el) => el === el.ownerDocument.activeElement),
    );

  await tabEnter(first);
  await tabEnter(unfold);
  await focused(refold);
  await page.keyboard.press('Tab');
  await focused(hang);
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await focused(first);
  await page.keyboard.press('Tab');
  await focused(second);
  await tabEnter(unfold);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await focused(replay);
  await page.keyboard.press('Shift+Tab');
  await focused(page.locator('[data-wren-home]'));
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await focused(first);
  await page.keyboard.press('Tab');
  await focused(second);
  assert.equal(await first.getAttribute('aria-pressed'), 'false');
}

test('the snowflakes unfold offline from the title and saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-snow-'));
  const saved = join(dir, 'three-beacon-flight.html');
  const screenshots = process.env.INFINITY_GALAXY_SNOW_SCREENSHOTS;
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
        async function enter() {
          if (route === 'saved map') await assertThreeBeacons(page);
          await page.locator('.portable-language select').selectOption(locale);
          await enterSnow(page, press);
          assert.equal(
            await page.locator('[data-snowflake-studio]').getAttribute('lang'),
            locale,
          );
          headings.add(
            await page
              .locator('[data-snowflake-studio]')
              .getByRole('heading', { level: 2 })
              .innerText(),
          );
        }
        try {
          await enter();
          if (input === 'keyboard') await checkStageFocus(page);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-snowflake-studio]')
              .screenshot({ path: join(screenshots, 'first.png') });
          }
          await firstPunch(page, press);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-snowflake-studio]')
              .screenshot({ path: join(screenshots, 'middle.png') });
          }
          await leaveSnow(page, press);
          await enter();
          await firstPunch(page, press);
          await page.context().close();
          page = await open(url, input);
          await enter();
          await firstPunch(page, press);

          await finishSnow(page, press, route === 'saved map');
          if (screenshots) {
            await page.locator('[data-snowflake-studio]').screenshot({
              path: join(
                screenshots,
                `${locale}-${route.replace(' ', '-')}-ending.png`,
              ),
              animations: 'disabled',
            });
          }
          await replaySnow(page, press);
          await leaveSnow(page, press);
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
