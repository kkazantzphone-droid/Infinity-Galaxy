import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  enterArm,
  leaveArm,
  firstStroke,
  finishArm,
  replayArm,
} from './drawing-arm-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = process.env.INFINITY_GALAXY_ARM_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_ARM_HTML))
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

async function drawStroke(page, input, press) {
  const sheet = page.locator('.linnea-sheet');
  await sheet.scrollIntoViewIfNeeded();
  const point = async (x) =>
    sheet.evaluate((el, x) => {
      const pt = el.createSVGPoint();
      pt.x = x;
      pt.y = 0;
      const screen = pt.matrixTransform(el.getScreenCTM());
      return { x: screen.x, y: screen.y };
    }, x);
  const start = await point(10),
    finish = await point(13),
    middle = start.x,
    end = finish.x,
    y = start.y;
  if (input === 'mouse') {
    await page.mouse.move(middle, y);
    await page.mouse.down();
    await page.mouse.move(end, y, { steps: 6 });
    await page.mouse.up();
  } else {
    const session = await page.context().newCDPSession(page);
    try {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: middle, y }],
      });
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: end, y }],
      });
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await session.detach();
    }
  }
  assert.equal(await sheet.getAttribute('data-strokes'), '1');
  const ink = await sheet
    .locator('[data-copy=true] polyline')
    .getAttribute('points');
  assert.ok(Math.abs(Number(ink.split(' ').at(-1).split(',')[0]) - 26) < 0.5);
  await press(page.locator('[data-undo]'));
  assert.equal(await sheet.getAttribute('data-strokes'), '0');
  if (input === 'mouse') {
    // Both strokes cross printed stars. The second must stay on the paper.
    for (const stroke of [
      [
        [10.14, -0.12],
        [11.32, -0.55],
        [12.47, -2.15],
        [13.03, -3.02],
      ],
      [
        [15.07, -1.33],
        [15.45, -0.8],
        [16.03, 0.15],
      ],
    ]) {
      const points = await sheet.evaluate(
        (el, path) =>
          path.map(([x, y]) => {
            const p = new window.DOMPoint(x, y).matrixTransform(
              el.getScreenCTM(),
            );
            return { x: p.x, y: p.y };
          }),
        stroke,
      );
      await page.mouse.move(points[0].x, points[0].y);
      await page.mouse.down();
      for (const p of points.slice(1))
        await page.mouse.move(p.x, p.y, { steps: 3 });
      await page.mouse.up();
    }
    assert.equal(await sheet.getAttribute('data-strokes'), '2');
    assert.equal(
      await page.evaluate(() => window.getSelection().toString()),
      '',
    );
  }
  await leaveArm(page, press);
  await enterArm(page, press);
}
test('the two enlarged signs are drawn offline from the title and saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-arm-'));
  const saved = join(dir, 'three-beacon-flight.html');
  const screenshots = process.env.INFINITY_GALAXY_ARM_SCREENSHOTS;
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
          await enterArm(page, press);
          assert.equal(
            await page.locator('[data-drawing-arm]').getAttribute('lang'),
            locale,
          );
          headings.add(
            await page
              .locator('[data-drawing-arm]')
              .getByRole('heading', { level: 2 })
              .innerText(),
          );
        }
        try {
          await enter();
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-drawing-arm]')
              .screenshot({ path: join(screenshots, 'first.png') });
          }
          if (input !== 'keyboard') await drawStroke(page, input, press);
          await firstStroke(page, press);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-drawing-arm]')
              .screenshot({ path: join(screenshots, 'middle.png') });
          }
          await leaveArm(page, press);
          await enter();
          await firstStroke(page, press);
          await page.context().close();
          page = await open(url, input);
          await enter();
          await firstStroke(page, press);

          await finishArm(page, press, route === 'saved map');
          const paperContainsAllAllowedInk = await page
            .locator('.linnea-signs svg rect')
            .evaluateAll((rects) =>
              rects.map((rect) => {
                const { x, y, width, height } = rect.getBBox();
                // The tracer travels x=9..17, y=-5..5 at either 1.5x or 2x enlargement.
                const radius = 0.21;
                return (
                  x < 13.5 - radius &&
                  x + width > 34 + radius &&
                  y < -10 - radius &&
                  y + height > 10 + radius
                );
              }),
            );
          assert.deepEqual(paperContainsAllAllowedInk, [true, true]);
          if (screenshots) {
            await page.locator('[data-drawing-arm]').screenshot({
              path: join(
                screenshots,
                `${locale}-${route.replace(' ', '-')}-ending.png`,
              ),
              animations: 'disabled',
            });
          }
          await replayArm(page, press);
          await leaveArm(page, press);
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
