import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  enterBeads,
  leaveBeads,
  firstNecklace,
  finishBeads,
  replayBeads,
} from './secret-beads-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = process.env.INFINITY_GALAXY_BEADS_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_BEADS_HTML))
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

async function directPan(p, input, press) {
  const bead = p.locator('[data-bead="2"]'),
    pan = p.locator('[data-pan="left"]');
  await press(bead);
  await press(p.locator('[data-pan="right"]'));
  assert.match(await bead.getAttribute('aria-label'), /./);
  await press(p.locator('[data-weigh]'));
  assert.equal(
    await p.locator('[data-tilt]').getAttribute('data-tilt'),
    'right',
  );
  if (input !== 'keyboard') {
    await bead.scrollIntoViewIfNeeded();
    const a = await bead.boundingBox(),
      b = await pan.boundingBox();
    const start = { x: a.x + a.width / 2, y: a.y + a.height / 2 },
      end = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    if (input === 'mouse') {
      await p.mouse.move(start.x, start.y);
      await p.mouse.down();
      await p.mouse.move(end.x, end.y, { steps: 8 });
      await p.mouse.up();
    } else {
      const session = await p.context().newCDPSession(p);
      try {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [start],
        });
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [end],
        });
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        });
      } finally {
        await session.detach();
      }
    }
    await press(p.locator('[data-weigh]'));
    await p.locator('[data-tilt="left"]').waitFor();
  }
}
test('the two secret beads are deduced offline from the title and saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-parade-'));
  const saved = join(dir, 'three-beacon-flight.html');
  const screenshots = process.env.INFINITY_GALAXY_BEADS_SCREENSHOTS;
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
        width: input === 'keyboard' ? 320 : input === 'touch' ? 320 : 1100,
        height: input === 'touch' ? 640 : 740,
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
          await enterBeads(page, press);
          assert.equal(
            await page.locator('[data-secret-beads]').getAttribute('lang'),
            locale,
          );
          headings.add(
            await page
              .locator('[data-secret-beads]')
              .getByRole('heading', { level: 2 })
              .innerText(),
          );
        }
        try {
          await enter();
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-secret-beads]')
              .screenshot({ path: join(screenshots, 'first.png') });
          }
          await directPan(page, input, press);
          await leaveBeads(page, press);
          await enter();
          await firstNecklace(page, press);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-secret-beads]')
              .screenshot({ path: join(screenshots, 'middle.png') });
          }
          await leaveBeads(page, press);
          await enter();
          await firstNecklace(page, press);
          await page.context().close();
          page = await open(url, input);
          await enter();
          await firstNecklace(page, press);

          await finishBeads(page, press, route === 'saved map');
          if (screenshots) {
            await page.locator('[data-secret-beads]').screenshot({
              path: join(
                screenshots,
                `${locale}-${route.replace(' ', '-')}-ending.png`,
              ),
              animations: 'disabled',
            });
          }
          await replayBeads(page, press);
          await leaveBeads(page, press);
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
