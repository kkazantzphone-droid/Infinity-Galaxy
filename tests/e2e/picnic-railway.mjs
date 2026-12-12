import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';
import { railway } from './picnic-railway-route.mjs';

const game = process.env.INFINITY_GALAXY_RAILWAY_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_RAILWAY_HTML))
  : new URL(
      '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
      import.meta.url,
    );
const card = (page) =>
  page.locator('[data-night-story="picnic-railway"]:visible');
async function enter(page, press) {
  await card(page)
    .locator('img')
    .evaluate((img) => img.decode());
  await press(card(page));
  await railway.start(page);
}
async function returnHome(page, press) {
  await press(page.locator(railway.home));
  await page.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(page).evaluate((el) => el === document.activeElement));
}
async function play(page, press) {
  await railway.wrong(page, press);
  await railway.first(page, press);
  await railway.finish(page, press);
}

test('a late first railway frame holds the departure pose', async (t) => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
  });
  t.after(() => browser.close());
  const page = await browser.newPage({
    offline: true,
    reducedMotion: 'no-preference',
  });
  await page.goto(game.href);
  const click = (control) => control.click();
  await enter(page, click);
  await railway.first(page, click);
  let recorded;
  await railway.finish(page, async (control) => {
    if ((await control.getAttribute('data-rail-action')) !== 'depart') {
      await click(control);
      return;
    }
    // Reproduce a callback carrying a real frame timestamp sampled before the effect registered.
    const early = await page.evaluate(
      () => new Promise((resolve) => window.requestAnimationFrame(resolve)),
    );
    const samples = await page
      .locator('[data-rail-scene]')
      .evaluateHandle((svg, stamp) => {
        const request = window.requestAnimationFrame.bind(window);
        const state = { early: stamp, registered: null, x: [] };
        const observer = new window.MutationObserver(() => {
          const matrix = svg
            .querySelector('[data-rail-engine]')
            .transform.baseVal.getItem(0).matrix;
          if (matrix.f === 275 && matrix.e !== state.x.at(-1))
            state.x.push(matrix.e);
        });
        observer.observe(svg, {
          attributes: true,
          childList: true,
          subtree: true,
        });
        window.requestAnimationFrame = (callback) => {
          if (!svg.closest('[data-rail-phase="meadow"]'))
            return request(callback);
          window.requestAnimationFrame = request;
          state.registered = window.performance.now();
          return request(() => callback(stamp));
        };
        return { observer, state };
      }, early);
    await click(control);
    await page.locator('[data-rail-phase="picnic"]').waitFor();
    recorded = await samples.evaluate(({ observer, state }) => {
      observer.disconnect();
      return state;
    });
    await samples.dispose();
  });
  assert.ok(recorded.registered > recorded.early);
  assert.equal(recorded.x[0], 410);
  assert.equal(recorded.x.at(-1), 133);
  assert.ok(recorded.x.length > 3);
  assert.ok(
    recorded.x.every((x, i, all) => !i || x < all[i - 1]),
    'Engine x at departure: ' + recorded.x.slice(0, 5).join(', '),
  );
});
test('Picnic Railway is playable from the harbour and the saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-railway-'));
  const saved = join(dir, 'three-beacon-flight.html');
  t.after(async () => {
    await rm(saved, { force: true });
    await rmdir(dir);
  });
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
  });
  t.after(() => browser.close());
  const errors = [],
    external = [];
  async function offlineFile(url, input) {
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
  const mouse = (control) => control.click();
  const harbour = await offlineFile(game, 'mouse');
  await enter(harbour, mouse);
  await play(harbour, mouse);
  await mouse(harbour.locator(railway.replay));
  await railway.start(harbour);
  await railway.wrong(harbour, mouse);
  await returnHome(harbour, mouse);
  assert.equal(
    await harbour.locator('[data-flight-code]').textContent(),
    'IG1-H-0-D',
  );
  await harbour.locator('[data-flight-open]').setInputFiles({
    name: 'synthetic-map.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(threeBeaconMap),
  });
  await assertThreeBeacons(harbour);
  const download = harbour.waitForEvent('download');
  await harbour.locator('[data-flight-save]').click();
  await (await download).saveAs(saved);
  await harbour.context().close();
  const original = await readFile(saved);
  const titles = new Set();
  for (const [locale, input] of [
    ['el-GR', 'touch'],
    ['de-DE', 'touch'],
    ['de-DE', 'keyboard'],
    ['en-GB', 'mouse'],
  ]) {
    await t.test(locale + ' / ' + input, async () => {
      const press =
        input === 'touch'
          ? (control) => control.tap()
          : input === 'keyboard'
            ? railway.keyboardPress
            : mouse;
      let page = await offlineFile(pathToFileURL(saved), input);
      async function fromMap() {
        await assertThreeBeacons(page);
        await page.locator('.portable-language select').selectOption(locale);
        await enter(page, press);
        const content = page.locator(railway.root);
        assert.equal(await content.getAttribute('lang'), locale);
        titles.add(
          await content.getByRole('heading', { level: 2 }).innerText(),
        );
        assert.ok(
          await content.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        );
      }
      try {
        await fromMap();
        await railway.first(page, press);
        await returnHome(page, press);
        await fromMap();
        await railway.first(page, press);
        await page.context().close();
        page = await offlineFile(pathToFileURL(saved), input);
        await fromMap();
        await play(page, press);
        await returnHome(page, press);
        await assertThreeBeacons(page);
        assert.equal(
          await page.locator('[data-flight-code]').textContent(),
          threeBeaconMap,
        );
        assert.ok(original.equals(await readFile(saved)));
      } finally {
        await page.context().close();
      }
    });
  }
  assert.equal(titles.size, 3);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
});
