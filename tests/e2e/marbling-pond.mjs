import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  enterMarbling,
  leaveMarbling,
  firstDrop,
  finishMarbling,
  replayMarbling,
} from './marbling-pond-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = process.env.INFINITY_GALAXY_MARBLE_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_MARBLE_HTML))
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

async function checkCombGestures(page) {
  const cell = page.locator('[data-drop="4"]');
  await cell.scrollIntoViewIfNeeded();
  const box = await cell.boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  const session = await page.context().newCDPSession(page);
  const touch = (type, px, py) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: px === undefined ? [] : [{ x: px, y: py, id: 1 }],
    });
  const edges = () =>
    page
      .locator('.petra-tray path')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('d')));
  const before = await edges();
  try {
    await touch('touchStart', x, y);
    await touch('touchMove', x + 27, y);
    await touch('touchCancel');
    assert.deepEqual(await edges(), before);
    for (const [direction, dx, dy] of [
      ['right', 27, 0],
      ['left', -27, 0],
      ['up', 0, -27],
      ['down', 0, 27],
    ]) {
      await page.locator('[data-comb="' + direction + '"]').tap();
      const expected = await edges();
      assert.notDeepEqual(expected, before);
      await page.locator('[data-undo]').tap();
      await touch('touchStart', x, y);
      await touch('touchMove', x + dx, y + dy);
      await touch('touchEnd');
      assert.deepEqual(await edges(), expected);
      await page.locator('[data-undo]').tap();
      assert.deepEqual(await edges(), before);
    }
  } finally {
    await session.detach();
  }
}

test('the marbled print dries offline from the title and saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-marble-'));
  const saved = join(dir, 'three-beacon-flight.html');
  const screenshots = process.env.INFINITY_GALAXY_MARBLE_SCREENSHOTS;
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
          await enterMarbling(page, press);
          const targets = await page
            .locator('[data-drop]')
            .evaluateAll((buttons) =>
              buttons.map((button) => {
                const { width, height } = button.getBoundingClientRect();
                return { width, height };
              }),
            );
          assert.equal(targets.length, 9);
          assert.ok(
            targets.every(({ width, height }) => width >= 44 && height >= 44),
          );
          assert.equal(
            await page.locator('[data-marbling-pond]').getAttribute('lang'),
            locale,
          );
          headings.add(
            await page
              .locator('[data-marbling-pond]')
              .getByRole('heading', { level: 2 })
              .innerText(),
          );
        }
        try {
          await enter();
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-marbling-pond]')
              .screenshot({ path: join(screenshots, 'first.png') });
          }
          await firstDrop(page, press);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-marbling-pond]')
              .screenshot({ path: join(screenshots, 'middle.png') });
          }
          await leaveMarbling(page, press);
          await enter();
          await firstDrop(page, press);
          await page.context().close();
          page = await open(url, input);
          await enter();
          await firstDrop(page, press);
          if (input === 'touch') await checkCombGestures(page);
          await finishMarbling(page, press, route === 'saved map');
          if (screenshots) {
            await page.locator('[data-marbling-pond]').screenshot({
              path: join(
                screenshots,
                `${locale}-${route.replace(' ', '-')}-ending.png`,
              ),
              animations: 'disabled',
            });
          }
          await replayMarbling(page, press);
          await leaveMarbling(page, press);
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
