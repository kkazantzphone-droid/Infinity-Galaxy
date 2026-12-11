import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  enterWindow,
  leaveWindow,
  firstSlide,
  lightWindow,
  replayWindow,
} from './starlight-window-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = process.env.INFINITY_GALAXY_WINDOW_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_WINDOW_HTML))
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

async function checkFingerSlides(page) {
  const board = page.locator('[data-starlight-window]');
  const layout = () => board.getAttribute('data-layout');
  const pane = (place) => board.locator('[data-pane="' + place + '"]');
  await pane(0).scrollIntoViewIfNeeded();
  const bounds = await pane(0).boundingBox();
  const x = bounds.x + bounds.width / 2,
    y = bounds.y + bounds.height / 2;
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, px, py) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: px === undefined ? [] : [{ x: px, y: py, id: 1 }],
    });
  try {
    // Both an incorrect direction and a canceled valid drag leave the pane
    // available. During a valid drag the painted pane follows the finger.
    await touch('touchStart', x, y);
    await touch('touchMove', x + 28, y);
    await touch('touchEnd');
    assert.equal(await layout(), '302514');
    const resting = await pane(0).boundingBox();
    await touch('touchStart', x, y);
    for (const dy of [7, 14, 21, 28]) await touch('touchMove', x, y + dy);
    await page.waitForFunction(
      (top) =>
        window.document.querySelector('[data-pane="0"]').getBoundingClientRect()
          .y >
        top + 20,
      resting.y,
    );
    assert.equal(await layout(), '302514');
    await touch('touchCancel');
    assert.equal(await layout(), '302514');
    assert.ok(Math.abs((await pane(0).boundingBox()).y - resting.y) < 1);
    await touch('touchStart', x, y);
    await touch('touchMove', x, y + 28);
    await touch('touchEnd');
    assert.equal(await layout(), '502314');
    await pane(3).tap();
    assert.equal(await layout(), '302514');
  } finally {
    await cdp.detach();
  }
}

async function checkMapAfterFingerSlide(page) {
  const board = page.locator('[data-starlight-window]');
  const pane = board.locator('[data-pane="0"]');
  await pane.scrollIntoViewIfNeeded();
  const tile = await pane.boundingBox();
  const grid = await board.locator('.window-panes').boundingBox();
  const home = await board.locator('[data-window-home]').boundingBox();
  const mapX = home.x + home.width / 2;
  const mapY = home.y + home.height / 2;
  const finger = await page.context().newCDPSession(page);
  const touch = (type, x, y) =>
    finger.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x === undefined ? [] : [{ x, y, id: 1 }],
    });
  try {
    await touch('touchStart', mapX, mapY);
    await touch('touchCancel');
    await touch('touchStart', mapX, mapY);
    await touch('touchMove', home.x - 12, mapY);
    await touch('touchEnd');
    assert.equal(await board.count(), 1);

    // Lifting outside the pane grid rejects the slide. Chromium may omit
    // the compatibility click for the very next tap, even on another control.
    const x = tile.x + tile.width / 2;
    await touch('touchStart', x, tile.y + tile.height / 2);
    await touch('touchMove', x, grid.y + grid.height + 10);
    await touch('touchEnd');
    assert.equal(await board.getAttribute('data-layout'), '302514');
    await touch('touchStart', mapX, mapY);
    await touch('touchEnd');
    await board.waitFor({ state: 'detached', timeout: 1000 });
    const invitation = page.locator(
      '[data-night-story="starlight-window"]:visible',
    );
    assert.ok(
      await invitation.evaluate((e) => e.ownerDocument.activeElement === e),
    );
  } finally {
    await finger.detach();
  }
}

test('the painted window shines offline from the title and saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-window-'));
  const saved = join(dir, 'three-beacon-flight.html');
  const screenshots = process.env.INFINITY_GALAXY_WINDOW_SCREENSHOTS;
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
          await enterWindow(page, press);
          assert.equal(
            await page.locator('[data-starlight-window]').getAttribute('lang'),
            locale,
          );
          headings.add(
            await page
              .locator('[data-starlight-window]')
              .getByRole('heading', { level: 2 })
              .innerText(),
          );
        }
        try {
          await enter();
          if (input === 'touch') {
            await checkMapAfterFingerSlide(page);
            await enter();
          }
          if (input === 'touch' && route === 'harbour')
            await checkFingerSlides(page);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-starlight-window]')
              .screenshot({ path: join(screenshots, 'first.png') });
          }
          await firstSlide(page, press);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-starlight-window]')
              .screenshot({ path: join(screenshots, 'middle.png') });
          }
          await leaveWindow(page, press);
          await enter();
          await firstSlide(page, press);
          await page.context().close();
          page = await open(url, input);
          await enter();
          await firstSlide(page, press);
          await lightWindow(
            page,
            press,
            ['el-GR', 'de-DE', 'en-GB'].indexOf(locale),
          );
          if (screenshots) {
            await page.locator('[data-starlight-window]').screenshot({
              path: join(
                screenshots,
                `${locale}-${route.replace(' ', '-')}-ending.png`,
              ),
              animations: 'disabled',
            });
          }
          await replayWindow(page, press);
          await leaveWindow(page, press);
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
