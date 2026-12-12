import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  enterLoft,
  leaveLoft,
  firstPull,
  finishLoft,
  replayLoft,
} from './pulley-loft-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = process.env.INFINITY_GALAXY_LOFT_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_LOFT_HTML))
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

async function dragRope(page, input, press) {
  await press(page.locator('[data-strands="2"]'));
  const grip = page.locator('[data-knot] circle');
  await grip.scrollIntoViewIfNeeded();
  const box = await grip.boundingBox();
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 },
    to = { x: start.x, y: start.y + 36 };
  if (input === 'mouse') {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await page.mouse.up();
  } else {
    const session = await page.context().newCDPSession(page);
    const send = (type, point) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: point ? [{ ...point, id: 1 }] : [],
      });
    try {
      await send('touchStart', start);
      await send('touchMove', to);
      await send('touchCancel');
      assert.equal(
        await page.locator('[data-line]').getAttribute('data-line'),
        '0',
      );
      await send('touchStart', start);
      await send('touchMove', to);
      await send('touchEnd');
    } finally {
      await session.detach();
    }
  }
  assert.equal(
    await page.locator('[data-line]').getAttribute('data-line'),
    '2',
  );
  await press(page.locator('[data-lower]'));
  assert.equal(
    await page.locator('[data-line]').getAttribute('data-line'),
    '0',
  );
  await press(page.locator('[data-strands="1"]'));
}
test('the baskets rise offline from the title and saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-loft-'));
  const saved = join(dir, 'three-beacon-flight.html');
  const screenshots = process.env.INFINITY_GALAXY_LOFT_SCREENSHOTS;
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
          await enterLoft(page, press);
          assert.equal(
            await page.locator('[data-pulley-loft]').getAttribute('lang'),
            locale,
          );
          headings.add(
            await page
              .locator('[data-pulley-loft]')
              .getByRole('heading', { level: 2 })
              .innerText(),
          );
        }
        try {
          await enter();
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-pulley-loft]')
              .screenshot({ path: join(screenshots, 'first.png') });
          }
          if (input !== 'keyboard') await dragRope(page, input, press);
          await firstPull(page, press);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-pulley-loft]')
              .screenshot({ path: join(screenshots, 'middle.png') });
          }
          await leaveLoft(page, press);
          await enter();
          await firstPull(page, press);
          await page.context().close();
          page = await open(url, input);
          await enter();
          await firstPull(page, press);

          await finishLoft(page, press, route === 'saved map');
          if (screenshots) {
            await page.locator('[data-pulley-loft]').screenshot({
              path: join(
                screenshots,
                `${locale}-${route.replace(' ', '-')}-ending.png`,
              ),
              animations: 'disabled',
            });
          }
          await replayLoft(page, press);
          await leaveLoft(page, press);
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
