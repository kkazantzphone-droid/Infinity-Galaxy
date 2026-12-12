import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  enterGardens,
  leaveGardens,
  firstGarden,
  finishGardens,
  replayGardens,
} from './neighbour-gardens-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = process.env.INFINITY_GALAXY_GARDENS_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_GARDENS_HTML))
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

test('the two neighbouring gardens are planted offline from the title and saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-parade-'));
  const saved = join(dir, 'three-beacon-flight.html');
  const screenshots = process.env.INFINITY_GALAXY_GARDENS_SCREENSHOTS;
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
          await enterGardens(page, press);
          assert.equal(
            await page.locator('[data-neighbour-gardens]').getAttribute('lang'),
            locale,
          );
          headings.add(
            await page
              .locator('[data-neighbour-gardens]')
              .getByRole('heading', { level: 2 })
              .innerText(),
          );
        }
        try {
          await enter();
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-neighbour-gardens]')
              .screenshot({ path: join(screenshots, 'first.png') });
          }
          await firstGarden(page, press);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-neighbour-gardens]')
              .screenshot({ path: join(screenshots, 'middle.png') });
          }
          await leaveGardens(page, press);
          await enter();
          await firstGarden(page, press);
          await page.context().close();
          page = await open(url, input);
          await enter();
          await firstGarden(page, press);

          await finishGardens(page, press, route === 'saved map');
          if (screenshots) {
            await page.locator('[data-neighbour-gardens]').screenshot({
              path: join(
                screenshots,
                `${locale}-${route.replace(' ', '-')}-ending.png`,
              ),
              animations: 'disabled',
            });
          }
          await replayGardens(page, press);
          await leaveGardens(page, press);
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
    'a carried seedling and a bee land on the two saved gardens at 320px',
    async () => {
      const page = await open(pathToFileURL(saved), 'touch');
      const tap = (button) => button.tap();
      try {
        await page.setViewportSize({ width: 320, height: 740 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.locator('.portable-language select').selectOption('el-GR');
        await enterGardens(page, tap);
        const garden = page.locator('[data-neighbour-gardens]');
        const field = garden.locator('[data-tuva-field]');
        const touch = await page.context().newCDPSession(page);
        const drag = async (start, end, cancel, held) => {
          await field.scrollIntoViewIfNeeded();
          const [from, to] = await field.evaluate(
            (svg, coords) =>
              coords.map(([x, y]) => {
                const pt = new window.DOMPoint(x, y).matrixTransform(
                  svg.getScreenCTM(),
                );
                return { x: pt.x, y: pt.y };
              }),
            [start, end],
          );
          await touch.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [from],
          });
          for (let i = 1; i <= 8; i++) {
            await touch.send('Input.dispatchTouchEvent', {
              type: 'touchMove',
              touchPoints: [
                {
                  x: from.x + ((to.x - from.x) * i) / 8,
                  y: from.y + ((to.y - from.y) * i) / 8,
                },
              ],
            });
          }
          if (held) {
            await page.evaluate(
              () =>
                new Promise((resolve) =>
                  window.requestAnimationFrame(() =>
                    window.requestAnimationFrame(resolve),
                  ),
                ),
            );
            await held();
          }
          await touch.send('Input.dispatchTouchEvent', {
            type: cancel ? 'touchCancel' : 'touchEnd',
            touchPoints: [],
          });
        };
        const plant = async (id, kind) => {
          await tap(garden.locator('[data-kind="' + kind + '"]'));
          await tap(garden.locator('[data-bed="' + id + '"]').first());
        };
        const first = ['pearl', 'daisy', 'star', 'daisy', 'pearl'];
        const second = ['bell', 'star', 'bell', 'star', 'daisy', 'pearl'];
        const packet = [519, 454],
          destination = [221, 88];
        await drag(packet, destination, true, async () => {
          const held = field.locator('[data-tuva-carry=pearl]');
          const x = Number(await held.getAttribute('data-x'));
          assert.ok(
            Math.abs(x - 211) < 1,
            'Expected the held root at 211, got ' + x,
          );
        });
        assert.equal(await field.locator('[data-tuva-bloom]').count(), 0);
        await tap(garden.locator('[data-kind=daisy]'));
        assert.equal(
          await garden
            .locator('[data-kind=daisy]')
            .getAttribute('aria-pressed'),
          'true',
        );
        await drag(packet, destination, false);
        const placed = field.locator('[data-tuva-bloom][data-cell="0"]');
        assert.equal(await placed.getAttribute('data-kind-name'), 'pearl');
        assert.ok(
          Math.abs(Number(await placed.getAttribute('data-root-x')) - 211) < 1,
        );
        await plant(1, 'pearl');
        assert.equal(await garden.getAttribute('data-clashes'), '1');
        assert.ok(
          (await field.locator('[data-tuva-wall][data-clash=true]').count()) >
            0,
        );
        for (let id = 1; id < first.length; id++) await plant(id, first[id]);
        assert.equal(await garden.getAttribute('data-clashes'), '0');
        assert.equal(
          await field.locator('[data-tuva-corner]').getAttribute('transform'),
          'translate(362 112)',
        );
        await tap(garden.locator('[data-gate]'));
        for (const [id, kind] of second.entries()) await plant(id, kind);
        await tap(garden.locator('[data-gate]'));
        assert.deepEqual(
          await garden
            .locator('[data-kept]')
            .evaluateAll((els) => els.map((el) => el.dataset.kept)),
          [first.join(','), second.join(',')],
        );
        for (const [index, cell] of [
          [0, 0],
          [1, 15],
        ]) {
          await tap(garden.locator('[data-visit="' + index + '"]'));
          const bee = field.locator('[data-tuva-bee]');
          const head = await bee.evaluate((el) => [
            Number(el.dataset.headX),
            Number(el.dataset.headY),
          ]);
          const flower = field.locator(
            '[data-tuva-bloom][data-cell="' + cell + '"]',
          );
          const pollen = await flower.evaluate((el) => [
            Number(el.dataset.pollenX),
            Number(el.dataset.pollenY),
          ]);
          const grip = await garden
            .locator('[data-tuva-bee-grip]')
            .evaluate((el) => {
              const b = el.getBoundingClientRect();
              const svg = el.parentElement.querySelector('[data-tuva-field]');
              const pt = new window.DOMPoint(
                b.x + b.width / 2,
                b.y + b.height / 2,
              ).matrixTransform(svg.getScreenCTM().inverse());
              return [pt.x, pt.y];
            });
          await drag(
            grip,
            grip.map((v, i) => v + pollen[i] - head[i]),
            false,
          );
          assert.deepEqual(
            await bee.evaluate((el) => [
              Number(el.dataset.headX),
              Number(el.dataset.headY),
            ]),
            pollen,
          );
        }
        await leaveGardens(page, tap);
        await assertThreeBeacons(page);
        assert.ok(original.equals(await readFile(saved)));
      } finally {
        await page.context().close();
      }
    },
  );
  assert.equal(headings.size, 3);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
});
