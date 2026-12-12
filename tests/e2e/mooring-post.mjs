import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  enterFerry,
  leaveFerry,
  firstLanding,
  finishFerry,
  replayFerry,
} from './mooring-post-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = process.env.INFINITY_GALAXY_FERRY_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_FERRY_HTML))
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

async function pullTail(page, input, press) {
  const rail = page.locator('.sigrid input');
  await rail.scrollIntoViewIfNeeded();
  const box = await rail.boundingBox();
  assert.ok(box);
  const y = box.y + box.height / 2,
    middle = box.x + box.width / 2,
    end = box.x + box.width - 7;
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
  assert.equal(await rail.inputValue(), '1');
  await press(page.locator('[data-action="ease"]'));
  assert.equal(await rail.inputValue(), '0');
}
test('the two flower ferries are moored offline from the title and saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-parade-'));
  const saved = join(dir, 'three-beacon-flight.html');
  const screenshots = process.env.INFINITY_GALAXY_FERRY_SCREENSHOTS;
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
          await enterFerry(page, press);
          assert.equal(
            await page.locator('[data-mooring-post]').getAttribute('lang'),
            locale,
          );
          headings.add(
            await page
              .locator('[data-mooring-post]')
              .getByRole('heading', { level: 2 })
              .innerText(),
          );
        }
        try {
          await enter();
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-mooring-post]')
              .screenshot({ path: join(screenshots, 'first.png') });
          }
          if (input !== 'keyboard') {
            await pullTail(page, input, press);
            await leaveFerry(page, press);
            await enter();
          }
          await firstLanding(page, press);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-mooring-post]')
              .screenshot({ path: join(screenshots, 'middle.png') });
          }
          await leaveFerry(page, press);
          await enter();
          await firstLanding(page, press);
          await page.context().close();
          page = await open(url, input);
          await enter();
          await firstLanding(page, press);

          await finishFerry(page, press, route === 'saved map');
          if (screenshots) {
            await page.locator('[data-mooring-post]').screenshot({
              path: join(
                screenshots,
                `${locale}-${route.replace(' ', '-')}-ending.png`,
              ),
              animations: 'disabled',
            });
          }
          await replayFerry(page, press);
          await leaveFerry(page, press);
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
  await t.test(
    'Greek saved map · wind and tighten the pictured ferry line',
    async () => {
      const page = await open(pathToFileURL(saved), 'touch');
      await page.setViewportSize({ width: 320, height: 740 });
      const session = await page.context().newCDPSession(page);
      try {
        await assertThreeBeacons(page);
        await page.locator('.portable-language select').selectOption('el-GR');
        await enterFerry(page, (button) => button.tap());
        const field = page.locator('[data-sigrid-stage="working"]');
        const root = page.locator('[data-mooring-post]');
        const value = async (name) =>
          Number(await root.getAttribute('data-' + name));
        const grip = (name) =>
          field.locator('[data-sigrid-grip="' + name + '"]');
        const point = (name) =>
          grip(name).evaluate((circle) => [
            circle.cx.baseVal.value,
            circle.cy.baseVal.value,
          ]);
        async function touch(points, cancel = false) {
          await field.scrollIntoViewIfNeeded();
          const screen = await field.evaluate(
            (svg, world) =>
              world.map(([x, y]) => {
                const p = new window.DOMPoint(x, y).matrixTransform(
                  svg.getScreenCTM(),
                );
                return { x: p.x, y: p.y };
              }),
            points,
          );
          for (const [i, p] of screen.entries()) {
            await session.send('Input.dispatchTouchEvent', {
              type: i === 0 ? 'touchStart' : 'touchMove',
              touchPoints: [p],
            });
          }
          await session.send('Input.dispatchTouchEvent', {
            type: cancel ? 'touchCancel' : 'touchEnd',
            touchPoints: [],
          });
        }
        for (let i = 0; i < 4; i++) await touch([await point('boat')]);
        assert.ok(Math.abs((await value('position')) - 4.8) < 0.001);
        await touch([await point('dock')]);
        assert.equal(await value('stage'), 0);
        const [x, y] = await point('wrap');
        const start = Math.atan2((y - 245) / 0.7, x - 168);
        const arc = Array.from({ length: 31 }, (_, i) => {
          const turns = (i * 1.25) / 30;
          const t = start + 2 * Math.PI * turns;
          return [
            168 + 28 * Math.cos(t) + 2,
            245 + 8 * turns + 19.6 * Math.sin(t) - 2,
          ];
        });
        await touch(arc.slice(0, 9), true);
        assert.equal(await value('wraps'), 0);
        await touch(arc);
        const turns = await value('wraps');
        assert.ok(turns > 1 && turns < 1.6);
        const knot = await point('wrap'),
          end = await point('tail');
        const dx = (end[0] - knot[0]) / 76,
          dy = (end[1] - knot[1]) / 76;
        await touch(
          [0, 15, 32, 53].map((n) => [end[0] + n * dx, end[1] + n * dy]),
        );
        assert.ok((await value('tail')) > 0.75);
        await touch([await point('dock')]);
        assert.equal(await value('stage'), 1);
        const card = root.locator('[data-kept]');
        assert.ok(
          Math.abs(Number(await card.getAttribute('data-kept')) - 4.8) < 0.001,
        );
        assert.ok(
          Math.abs(Number(await card.getAttribute('data-wraps')) - turns) <
            0.15,
        );
        await leaveFerry(page, (button) => button.tap());
        await assertThreeBeacons(page);
      } finally {
        await session.detach();
        await page.context().close();
      }
    },
  );
  assert.equal(headings.size, 3);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
});
