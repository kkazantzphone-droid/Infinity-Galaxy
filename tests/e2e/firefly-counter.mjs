import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  enterCounter,
  leaveCounter,
  firstPond,
  finishCounter,
  replayCounter,
} from './firefly-counter-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = process.env.INFINITY_GALAXY_COUNTER_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_COUNTER_HTML))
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

async function crank(page, input, press) {
  const svg = page.locator('.asta-wheel');
  await svg.scrollIntoViewIfNeeded();
  const initialTop = (await svg.boundingBox()).y;
  const handle = svg.locator('[data-asta-grip]');
  const rect = await handle.boundingBox();
  assert.ok(rect && rect.width >= 44 && rect.height >= 44);
  await press(handle);
  assert.equal(
    await page.locator('[data-firefly-counter]').getAttribute('data-wheels'),
    '0,1',
  );
  await press(page.locator('[data-back]'));
  const empty = await svg.evaluate((element) => {
    const p = new window.DOMPoint(-42, 2).matrixTransform(
      element.getScreenCTM(),
    );
    return { x: p.x, y: p.y };
  });
  if (input === 'touch') await page.touchscreen.tap(empty.x, empty.y);
  else await page.mouse.click(empty.x, empty.y);
  assert.equal(
    await page.locator('[data-firefly-counter]').getAttribute('data-wheels'),
    '0,0',
  );
  const points = await svg.evaluate((el) =>
    Array.from({ length: 29 }, (_, i) => {
      const a = (i * Math.PI) / 12;
      const p = new window.DOMPoint(
        61 + 33 * Math.cos(a),
        63 + 33 * Math.sin(a),
      ).matrixTransform(el.getScreenCTM());
      return { x: p.x, y: p.y };
    }),
  );
  if (input === 'mouse') {
    await page.mouse.move(points[0].x, points[0].y);
    await page.mouse.down();
    for (const pt of points.slice(1)) await page.mouse.move(pt.x, pt.y);
    await page.mouse.up();
  } else {
    const session = await page.context().newCDPSession(page);
    try {
      for (const [i, pt] of points.entries())
        await session.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [pt],
        });
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await session.detach();
    }
  }
  assert.equal(
    await page.locator('[data-firefly-counter]').getAttribute('data-wheels'),
    '1,0',
  );
  assert.ok(Math.abs((await svg.boundingBox()).y - initialTop) < 0.1);
  await press(page.locator('[data-back]'));
  assert.equal(
    await page.locator('[data-firefly-counter]').getAttribute('data-wheels'),
    '0,2',
  );
}
test('the two firefly swarms are counted offline from the title and saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-parade-'));
  const saved = join(dir, 'three-beacon-flight.html');
  const screenshots = process.env.INFINITY_GALAXY_COUNTER_SCREENSHOTS;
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
          await enterCounter(page, press);
          assert.equal(
            await page.locator('[data-firefly-counter]').getAttribute('lang'),
            locale,
          );
          headings.add(
            await page
              .locator('[data-firefly-counter]')
              .getByRole('heading', { level: 2 })
              .innerText(),
          );
        }
        try {
          await enter();
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-firefly-counter]')
              .screenshot({ path: join(screenshots, 'first.png') });
          }
          if (input !== 'keyboard') {
            await crank(page, input, press);
            await leaveCounter(page, press);
            await enter();
          }
          await firstPond(page, press);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-firefly-counter]')
              .screenshot({ path: join(screenshots, 'middle.png') });
          }
          await leaveCounter(page, press);
          await enter();
          await firstPond(page, press);
          await page.context().close();
          page = await open(url, input);
          await enter();
          await firstPond(page, press);

          await finishCounter(page, press, route === 'saved map');
          if (screenshots) {
            await page.locator('[data-firefly-counter]').screenshot({
              path: join(
                screenshots,
                `${locale}-${route.replace(' ', '-')}-ending.png`,
              ),
              animations: 'disabled',
            });
          }
          await replayCounter(page, press);
          await leaveCounter(page, press);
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
