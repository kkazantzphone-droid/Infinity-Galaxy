import { tabBudget } from './story-keyboard.mjs';
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const portable = process.env.INFINITY_GALAXY_RAINWHEEL_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_RAINWHEEL_HTML))
  : new URL(
      '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
      import.meta.url,
    );
const card = (page) => page.locator('[data-night-story="rainwheel"]:visible');
const board = (page) => page.locator('[data-rainwheel]');
const button = (page, action) =>
  board(page).locator(`[data-rain-action="${action}"]`);

async function activate(control, input) {
  if (input === 'touch') return control.tap();
  if (input === 'mouse') return control.click();
  const keys = control.page().keyboard;
  const limit = await tabBudget(control.page());
  for (let steps = 0; steps < limit; steps++) {
    if (
      await control.evaluate((element) => element === document.activeElement)
    ) {
      return keys.press('Enter');
    }
    await keys.press('Tab');
  }
  assert.fail('Tab could not reach ' + control);
}

function phase(page, round, state) {
  return page
    .locator(
      `[data-rainwheel][data-rain-round="${round}"][data-rain-phase="${state}"]`,
    )
    .waitFor();
}

async function assertCue(page, action) {
  const cue = board(page).locator('[data-rain-cue="true"]:visible');
  assert.equal(await cue.count(), 1);
  assert.equal(await cue.getAttribute('data-rain-action'), action);
}

async function open(page, input) {
  await card(page)
    .locator('img')
    .evaluate((picture) => picture.decode());
  await activate(card(page), input);
  await phase(page, 1, 'aim');
  await assertCue(page, 'lower');
}

async function downhillEnd(page, gutter) {
  return board(page)
    .locator(`line[data-rain-gutter="${gutter}"]`)
    .evaluate((line) => {
      const start = { x: line.x1.baseVal.value, y: line.y1.baseVal.value };
      const end = { x: line.x2.baseVal.value, y: line.y2.baseVal.value };
      const { width, height } = line.getBoundingClientRect();
      if (
        width < 10 ||
        height < 1 ||
        window.getComputedStyle(line).stroke === 'none'
      ) {
        throw Error('The rendered gutter must have a visible slope.');
      }
      return start.y > end.y ? start : end;
    });
}

async function landedPath(page) {
  const { points, drop } = await board(page).evaluate((element) => {
    const trace = element.querySelector('[data-rain-trace]');
    const bead = element.querySelector('[data-rain-drop]');
    return {
      points: Array.from(trace.points, ({ x, y }) => ({ x, y })),
      drop: { x: bead.cx.baseVal.value, y: bead.cy.baseVal.value },
    };
  });
  assert.ok(
    points.length >= 4,
    'Water should fall, travel along a gutter and fall again.',
  );
  assert.deepEqual(
    drop,
    points.at(-1),
    'The visible drop should arrive at the end of the wet track.',
  );
  for (let i = 1; i < points.length; i++) {
    assert.ok(
      points[i].y >= points[i - 1].y,
      'The rendered water must travel downhill.',
    );
  }
  return points;
}

async function finish(page, input) {
  const art = board(page).locator('[data-rain-art]');
  await art.evaluate((picture) => picture.decode());
  const opening = await art.getAttribute('src');
  const downhillBefore = await downhillEnd(page, 'lower');
  await activate(button(page, 'release'), input);
  await phase(page, 1, 'puddle');
  const puddlePath = await landedPath(page);
  await assertCue(page, 'lower');
  if (input === 'keyboard') {
    assert.ok(
      await button(page, 'lower').evaluate(
        (target) => target === document.activeElement,
      ),
      'On a keyboard miss, focus follows the visible repair cue.',
    );
  }
  await activate(button(page, 'lower'), input);
  const downhillAfter = await downhillEnd(page, 'lower');
  assert.ok(
    downhillAfter.x < downhillBefore.x,
    'Tipping must move the downhill end to the left.',
  );
  await assertCue(page, 'release');
  await activate(button(page, 'release'), input);
  await phase(page, 1, 'wheel');
  const firstPath = await landedPath(page);
  assert.equal(firstPath.at(-1).x, downhillAfter.x);
  assert.equal(puddlePath.at(-1).x, downhillBefore.x);
  await board(page).locator('[data-rain-wheel][data-turning="true"]').waitFor();
  await phase(page, 2, 'aim');
  await assertCue(page, 'upper');
  await activate(button(page, 'release'), input);
  await phase(page, 2, 'puddle');
  await activate(button(page, 'upper'), input);
  await assertCue(page, 'release');
  await activate(button(page, 'release'), input);
  await phase(page, 2, 'wheel');
  const secondPath = await landedPath(page);
  assert.ok(
    secondPath[0].x < firstPath[0].x,
    'The next drop must come from the other spout.',
  );
  assert.ok(
    secondPath.length > firstPath.length,
    'The second route uses both gutters.',
  );
  await phase(page, 2, 'pond');
  await art.evaluate((picture) => picture.decode());
  assert.notEqual(
    await art.getAttribute('src'),
    opening,
    'A full pond and leaf boat have their own painting.',
  );
}

test('guide both roof spouts to the rainwheel from the offline harbour and a saved flight', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'infinity-rainwheel-'));
  const saved = join(directory, 'three-beacon-flight.html');
  t.after(async () => {
    await rm(saved, { force: true });
    await rmdir(directory);
  });
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
  });
  t.after(() => browser.close());
  const errors = [];
  const external = [];
  async function offlineFile(url, input) {
    const context = await browser.newContext({
      offline: true,
      reducedMotion: input === 'keyboard' ? 'reduce' : 'no-preference',
      hasTouch: input === 'touch',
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
  const harbour = await offlineFile(portable, 'mouse');
  await open(harbour, 'mouse');
  await finish(harbour, 'mouse');
  await button(harbour, 'replay').click();
  await phase(harbour, 1, 'aim');
  await button(harbour, 'home').click();
  await card(harbour).waitFor();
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
  const downloading = harbour.waitForEvent('download');
  await harbour.locator('[data-flight-save]').click();
  await (await downloading).saveAs(saved);
  await harbour.context().close();
  const original = await readFile(saved);
  const titles = new Set();
  for (const [locale, input] of [
    ['el-GR', 'touch'],
    ['en-GB', 'mouse'],
    ['de-DE', 'keyboard'],
  ]) {
    await t.test(locale + ' / ' + input, async () => {
      let page = await offlineFile(pathToFileURL(saved), input);
      async function fromMap() {
        await assertThreeBeacons(page);
        await page.locator('.portable-language select').selectOption(locale);
        await open(page, input);
        titles.add(
          await board(page).getByRole('heading', { level: 2 }).innerText(),
        );
      }
      try {
        await fromMap();
        await activate(button(page, 'lower'), input);
        await activate(button(page, 'home'), input);
        await fromMap();
        await activate(button(page, 'release'), input);
        await phase(page, 1, 'puddle');
        await page.context().close();
        page = await offlineFile(pathToFileURL(saved), input);
        await fromMap();
        await finish(page, input);
        await activate(button(page, 'home'), input);
        await assertThreeBeacons(page);
        assert.equal(
          await page.locator('[data-flight-code]').textContent(),
          threeBeaconMap,
        );
        assert.ok(
          original.equals(await readFile(saved)),
          'The saved HTML changed during a side story.',
        );
      } finally {
        await page.context().close();
      }
    });
  }
  assert.equal(titles.size, 3);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
});
