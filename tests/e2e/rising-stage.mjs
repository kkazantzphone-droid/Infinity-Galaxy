import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  enterLift,
  leaveLift,
  firstPress,
  finishLift,
  replayLift,
} from './rising-stage-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = process.env.INFINITY_GALAXY_LIFT_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_LIFT_HTML))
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

async function dragHandle(page, input, press) {
  const svg = page.locator('.tilda svg');
  await svg.scrollIntoViewIfNeeded();
  const point = async (y) =>
    svg.evaluate((el, y) => {
      const p = el.createSVGPoint();
      p.x = 29;
      p.y = y;
      const q = p.matrixTransform(el.getScreenCTM());
      return { x: q.x, y: q.y };
    }, y);
  const a = await point(10),
    b = await point(14);
  if (input === 'mouse') {
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 5 });
    await page.mouse.up();
  } else {
    const session = await page.context().newCDPSession(page);
    const send = (type, q) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: q ? [q] : [],
      });
    try {
      await send('touchStart', a);
      await send('touchMove', b);
      await send('touchCancel');
      assert.equal(await svg.getAttribute('data-stroke'), '0');
      await send('touchStart', a);
      await send('touchMove', b);
      await send('touchEnd');
      assert.equal(await svg.getAttribute('data-stroke'), '2');
      for (let i = 0; i < 4; i++) await press(page.locator('[data-pull]'));
      await press(page.locator('[data-fit="2"]'));
      const start = await point(10);
      const target = await point(21);
      await send('touchStart', start);
      await send('touchMove', target);
      assert.equal(await svg.getAttribute('data-stroke'), '5.5');
      await send('touchEnd');
      assert.equal(await svg.getAttribute('data-stroke'), '5.5');
      for (let i = 0; i < 11; i++) await press(page.locator('[data-pull]'));
      await press(page.locator('[data-fit="1"]'));
      return;
    } finally {
      await session.detach();
    }
  }
  assert.equal(await svg.getAttribute('data-stroke'), '2');
  await press(page.locator('[data-pull]'));
  assert.equal(await svg.getAttribute('data-stroke'), '1.5');
  for (let i = 0; i < 3; i++) await press(page.locator('[data-pull]'));
}
test('the two stage puppets take a bow offline from the title and saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-lift-'));
  const saved = join(dir, 'three-beacon-flight.html');
  const screenshots = process.env.INFINITY_GALAXY_LIFT_SCREENSHOTS;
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
          await enterLift(page, press);
          assert.equal(
            await page.locator('[data-rising-stage]').getAttribute('lang'),
            locale,
          );
          headings.add(
            await page
              .locator('[data-rising-stage]')
              .getByRole('heading', { level: 2 })
              .innerText(),
          );
        }
        try {
          await enter();
          const handle = page.locator('[data-handle]');
          if (input !== 'keyboard') {
            await press(handle);
            assert.equal(
              await page.locator('.tilda svg').getAttribute('data-stroke'),
              '0.5',
            );
            await press(page.locator('[data-pull]'));
          }
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-rising-stage]')
              .screenshot({ path: join(screenshots, 'first.png') });
          }
          if (input !== 'keyboard') await dragHandle(page, input, press);
          await firstPress(page, press);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-rising-stage]')
              .screenshot({ path: join(screenshots, 'middle.png') });
          }
          await leaveLift(page, press);
          await enter();
          await firstPress(page, press);
          await page.context().close();
          page = await open(url, input);
          await enter();
          await firstPress(page, press);

          await finishLift(page, press, route === 'saved map');
          const bows = page.locator('[data-tilda-bow]');
          const animals = await bows
            .locator('[data-tilda-puppet]')
            .evaluateAll((nodes) =>
              nodes.map((n) => n.getAttribute('data-tilda-puppet')),
            );
          assert.deepEqual(animals, ['songbird', 'whale']);
          for (const actor of [0, 1]) {
            await press(bows.nth(actor));
            assert.equal(
              await bows
                .nth(actor)
                .locator('[data-tilda-bowing]')
                .getAttribute('data-tilda-bowing'),
              'false',
            );
            assert.equal(
              await bows.nth(1 - actor).getAttribute('aria-pressed'),
              'true',
            );
            await press(bows.nth(actor));
          }
          if (screenshots) {
            await page.locator('[data-rising-stage]').screenshot({
              path: join(
                screenshots,
                `${locale}-${route.replace(' ', '-')}-ending.png`,
              ),
              animations: 'disabled',
            });
          }
          await replayLift(page, press);
          await leaveLift(page, press);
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
