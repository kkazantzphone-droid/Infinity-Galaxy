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

const game = process.env.INFINITY_GALAXY_CAMERA_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_CAMERA_HTML))
  : new URL(
      '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
      import.meta.url,
    );
const card = (page) =>
  page.locator('[data-night-story="woodland-camera"]:visible');
const board = (page) => page.locator('[data-woodland-camera]');
const action = (page, name) =>
  board(page).locator(`[data-camera-action="${name}"]`);
const scene = (page) => board(page).locator('[data-camera-scene]');

async function tabTo(target) {
  const limit = await tabBudget(target.page());
  for (let steps = 0; steps < limit; steps++) {
    if (await target.evaluate((element) => element === document.activeElement))
      return;
    await target.page().keyboard.press('Tab');
  }
  assert.fail('Tab could not reach ' + target);
}

async function activate(target, input) {
  if (input === 'touch') return target.tap();
  if (input === 'mouse') return target.click();
  await tabTo(target);
  return target.page().keyboard.press('Enter');
}

async function waitForScene(page, count, phase) {
  await page
    .locator(
      `[data-woodland-camera][data-camera-count="${count}"][data-camera-phase="${phase}"]`,
    )
    .waitFor();
}

async function visit(page, input) {
  await card(page)
    .locator('img')
    .evaluate((picture) => picture.decode());
  await activate(card(page), input);
  await waitForScene(page, 0, 'aim');
  await board(page).locator('[data-camera-clue]:visible').waitFor();
}

async function aim(page, input, xPercent, yPercent) {
  const field = scene(page);
  const frame = board(page).locator('[data-camera-sight]');
  if (input === 'keyboard') {
    await tabTo(field);
    for (const [axis, target, increase, decrease] of [
      ['x', xPercent, 'ArrowRight', 'ArrowLeft'],
      ['y', yPercent, 'ArrowDown', 'ArrowUp'],
    ]) {
      for (let step = 0; step < 15; step++) {
        const value = Number(
          await board(page).getAttribute('data-camera-' + axis),
        );
        if (Math.abs(target - value) <= 4) break;
        await page.keyboard.press(target > value ? increase : decrease);
      }
    }
  } else {
    const box = await field.boundingBox();
    const position = {
      x: (box.width * xPercent) / 100,
      y: (box.height * yPercent) / 100,
    };
    if (input === 'touch') await field.tap({ position });
    else await field.click({ position });
  }
  const fieldBox = await field.boundingBox();
  const frameBox = await frame.boundingBox();
  const currentX =
    (100 * (frameBox.x + frameBox.width / 2 - fieldBox.x)) / fieldBox.width;
  const currentY =
    (100 * (frameBox.y + frameBox.height / 2 - fieldBox.y)) / fieldBox.height;
  assert.ok(
    Math.abs(currentX - xPercent) <= 5 && Math.abs(currentY - yPercent) <= 5,
    'The visible frame should reach the selected part of the painting.',
  );
}

// These are landmarks in the exported clearing painting, independent of the hit-test implementation.
const friends = [
  { animal: 'squirrel', x: 27.5, y: 19.5 },
  { animal: 'kingfisher', x: 79.5, y: 17 },
  { animal: 'badger', x: 74, y: 62.2 },
];

async function shoot(page, input, index) {
  const friend = friends[index];
  assert.equal(
    await board(page).getAttribute('data-camera-subject'),
    friend.animal,
  );
  await aim(page, input, friend.x, friend.y);
  const expectedX = Number(await board(page).getAttribute('data-camera-x'));
  const expectedY = Number(await board(page).getAttribute('data-camera-y'));
  await activate(action(page, 'shutter'), input);
  await waitForScene(page, index + 1, 'photo');
  const print = board(page).locator(
    `[data-camera-photo="${friend.animal}"]:visible`,
  );
  const captured = await print.evaluate((svg) => {
    const crop = svg.viewBox.baseVal;
    const image = svg.querySelector('image');
    return {
      x: (100 * (crop.x + crop.width / 2)) / image.width.baseVal.value,
      y: (100 * (crop.y + crop.height / 2)) / image.height.baseVal.value,
      sameClearing:
        image.href.baseVal ===
        svg.closest('[data-woodland-camera]').querySelector('[data-camera-art]')
          .src,
    };
  });
  assert.ok(
    captured.sameClearing,
    'The album must contain a print from the actual clearing.',
  );
  assert.ok(
    Math.abs(captured.x - expectedX) < 0.1 &&
      Math.abs(captured.y - expectedY) < 0.1,
    'The photograph should keep the crop the child chose.',
  );
  await waitForScene(
    page,
    index + 1,
    index === friends.length - 1 ? 'portrait' : 'aim',
  );
}

async function takeAlbum(page, input) {
  const art = board(page).locator('[data-camera-art]');
  await art.evaluate((picture) => picture.decode());
  const clearing = await art.getAttribute('src');
  await activate(action(page, 'shutter'), input);
  await waitForScene(page, 0, 'miss');
  await shoot(page, input, 0);
  await aim(page, input, 50, 76);
  await activate(action(page, 'shutter'), input);
  await waitForScene(page, 1, 'miss');
  await board(page)
    .locator('[data-camera-photo="squirrel"]:visible')
    .first()
    .waitFor();
  await shoot(page, input, 1);
  await shoot(page, input, 2);
  await art.evaluate((picture) => picture.decode());
  assert.notEqual(
    await art.getAttribute('src'),
    clearing,
    'Completing the album reveals its own group portrait.',
  );
}

test('Otto’s woodland photographs can be found from a new flight and a saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-woodland-camera-'));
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
  const harbour = await offlineFile(game, 'mouse');
  await visit(harbour, 'mouse');
  await takeAlbum(harbour, 'mouse');
  await action(harbour, 'replay').click();
  await waitForScene(harbour, 0, 'aim');
  await action(harbour, 'home').click();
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
        await visit(page, input);
        titles.add(
          await board(page).getByRole('heading', { level: 2 }).innerText(),
        );
      }
      try {
        await fromMap();
        await shoot(page, input, 0);
        await activate(action(page, 'home'), input);
        await fromMap();
        await shoot(page, input, 0);
        await page.context().close();
        page = await offlineFile(pathToFileURL(saved), input);
        await fromMap();
        await takeAlbum(page, input);
        await activate(action(page, 'home'), input);
        await assertThreeBeacons(page);
        assert.equal(
          await page.locator('[data-flight-code]').textContent(),
          threeBeaconMap,
        );
        assert.ok(
          original.equals(await readFile(saved)),
          'Taking woodland photos changed the saved flight.',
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
