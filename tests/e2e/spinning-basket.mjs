import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  enterBasket,
  leaveBasket,
  firstPlate,
  finishBasket,
  replayBasket,
} from './spinning-basket-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = process.env.INFINITY_GALAXY_BASKET_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_BASKET_HTML))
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

async function turnCrank(page, input, press) {
  const wheel = page.locator('.runa-wheel');
  await wheel.scrollIntoViewIfNeeded();
  const box = await wheel.boundingBox();
  assert.ok(box);
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2,
    r = Math.min(box.width, box.height) * 0.32;
  const points = Array.from({ length: 13 }, (_, i) => ({
    x: x + r * Math.cos((i * Math.PI) / 12),
    y: y + r * Math.sin((i * Math.PI) / 12),
  }));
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
  assert.ok(
    Number(
      await page.locator('[data-spinning-basket]').getAttribute('data-bowl'),
    ) > 0,
  );
  await press(page.locator('[data-action="brake"]'));
  assert.equal(
    await page.locator('[data-spinning-basket]').getAttribute('data-speed'),
    '0',
  );
}
test('the two picnic plates are spun and served offline from the title and saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-parade-'));
  const saved = join(dir, 'three-beacon-flight.html');
  const screenshots = process.env.INFINITY_GALAXY_BASKET_SCREENSHOTS;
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
          await enterBasket(page, press);
          assert.equal(
            await page.locator('[data-spinning-basket]').getAttribute('lang'),
            locale,
          );
          headings.add(
            await page
              .locator('[data-spinning-basket]')
              .getByRole('heading', { level: 2 })
              .innerText(),
          );
        }
        try {
          await enter();
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-spinning-basket]')
              .screenshot({ path: join(screenshots, 'first.png') });
          }
          if (input !== 'keyboard') {
            await turnCrank(page, input, press);
            await leaveBasket(page, press);
            await enter();
          }
          await firstPlate(page, press);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-spinning-basket]')
              .screenshot({ path: join(screenshots, 'middle.png') });
          }
          await leaveBasket(page, press);
          await enter();
          await firstPlate(page, press);
          await page.context().close();
          page = await open(url, input);
          await enter();
          await firstPlate(page, press);

          await finishBasket(page, press, route === 'saved map');
          if (screenshots) {
            await page.locator('[data-spinning-basket]').screenshot({
              path: join(
                screenshots,
                `${locale}-${route.replace(' ', '-')}-ending.png`,
              ),
              animations: 'disabled',
            });
          }
          await replayBasket(page, press);
          await leaveBasket(page, press);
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
test('a finger on the painted crank controls its angle, water and both picnic receipts at 320px', async (t) => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
  });
  t.after(() => browser.close());
  const context = await browser.newContext({
    hasTouch: true,
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 320, height: 740 },
  });
  const p = await context.newPage();
  await p.goto(game.href);
  await enterBasket(p, (el) => el.tap());
  const scene = p.locator('[data-runa-field]'),
    root = p.locator('[data-spinning-basket]'),
    cdp = await context.newCDPSession(p);
  const send = async (type, point) => {
    let touchPoints = [];
    if (point) {
      const end = await scene.evaluate((s, [x, y]) => {
        const v = new window.DOMPoint(x, y).matrixTransform(s.getScreenCTM());
        return { x: v.x, y: v.y };
      }, point);
      touchPoints = [end];
    }
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await p.evaluate(
      () =>
        new Promise((resolve) =>
          window.requestAnimationFrame(() =>
            window.requestAnimationFrame(resolve),
          ),
        ),
    );
  };
  const model = () =>
    root.evaluate((s) =>
      ['hand', 'angle', 'speed', 'bowl', 'poured', 'leaves'].map((k) =>
        Number(s.dataset[k]),
      ),
    );
  const arc = (a) => [
    331 + 72 * Math.cos((a * Math.PI) / 180),
    199 + 72 * Math.sin((a * Math.PI) / 180),
  ];
  const tap = async (pos) => {
    await send('touchStart', pos);
    await send('touchEnd');
  };
  const zero = await model();
  await send('touchStart', [205, 78]);
  await send('touchMove', arc(45));
  await send('touchEnd');
  assert.deepEqual(await model(), zero);
  await send('touchStart', arc(0));
  await send('touchMove', arc(27));
  let [hand, angle] = await model();
  assert.ok(Math.abs(hand - 27) < 0.03);
  assert.equal(angle, 30);
  await send('touchMove', arc(-5));
  [hand, angle] = await model();
  assert.ok(Math.abs(hand + 5) < 0.03);
  assert.ok(angle < 30);
  await send('touchCancel');
  assert.deepEqual(await model(), zero);
  await tap(arc(0));
  assert.equal((await model())[0], 22.5);
  assert.equal((await model())[2], 1.5);
  const before = await model();
  await send('touchStart', [454.2, 106.6]);
  assert.equal((await model())[2], 0);
  await send('touchCancel');
  assert.deepEqual(await model(), before);
  await send('touchStart', arc(22.5));
  for (let a = 45; a <= 202.5; a += 22.5) await send('touchMove', arc(a));
  await send('touchEnd');
  assert.ok(Math.abs((await model())[0] - 202.5) < 0.06);
  await tap([454.2, 106.6]);
  assert.equal((await model())[2], 0);
  const stopped = await model();
  assert.ok(stopped[3] >= 4);
  await send('touchStart', [501, 234]);
  await send('touchMove', [501, 214]);
  assert.ok(Math.abs((await model())[4] - 0.4 * stopped[3]) < 0.01);
  await send('touchCancel');
  assert.deepEqual(await model(), stopped);
  await send('touchStart', [501, 234]);
  await send('touchMove', [501, 214]);
  await send('touchEnd');
  assert.ok(Math.abs((await model())[4] - 0.4 * stopped[3]) < 0.01);
  await tap([501, 234]);
  let m = await model();
  assert.equal(m[3], 0);
  assert.ok(Math.abs(m[4] + m[5] - 8) < 0.001);
  const first = m;
  await tap([498, 331]);
  assert.equal(await root.getAttribute('data-stage'), '1');
  const secondRoot = p.locator('[data-action="left"]');
  for (let i = 0; i < 4; i++) await secondRoot.tap();
  await tap([454.2, 106.6]);
  await tap([501, 234]);
  m = await model();
  assert.ok(m[4] >= 5 && m[4] < 10);
  const second = m;
  await tap([498, 331]);
  assert.equal(await root.getAttribute('data-stage'), '2');
  for (const [i, d] of [first, second].entries()) {
    const x = i ? 453 : 234,
      plate = p.locator('[data-runa-dish="' + i + '"]');
    await tap([x, 249]);
    assert.equal(await plate.getAttribute('data-raised'), 'true');
    const jar = plate.locator('[data-runa-jar]'),
      water = Number(
        await jar.locator('[data-runa-level]').getAttribute('height'),
      );
    assert.ok(Math.abs(water - (62 * d[4]) / (i ? 10 : 8)) < 0.001);
    const leaves = plate.locator('[data-runa-leaves]');
    assert.equal(Number(await leaves.getAttribute('data-angle')), d[1]);
    assert.equal(
      Number(await leaves.getAttribute('data-wet')),
      d[5] / (i ? 10 : 8),
    );
    await tap([x, 185]);
    assert.equal(await plate.getAttribute('data-raised'), 'false');
  }
});
