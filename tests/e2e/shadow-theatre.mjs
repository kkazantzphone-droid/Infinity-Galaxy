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

// An isolated catalogue preview can be substituted during development.
const game = process.env.INFINITY_GALAXY_THEATRE_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_THEATRE_HTML)).href
  : new URL(
      '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
      import.meta.url,
    ).href;
const root = '[data-shadow-theatre]';
const invitation = '[data-night-story="shadow-theatre"]:visible';
const action = (page, name) => page.locator(`[data-theatre-action="${name}"]`);
const scene = (page, name) =>
  page.locator(`${root}[data-theatre-scene="${name}"]`);

async function perform(button, input) {
  if (input === 'touch') return button.tap();
  if (input === 'keyboard') {
    const keyboard = button.page().keyboard;
    const limit = await tabBudget(button.page());
    for (let steps = 0; steps < limit; steps++) {
      if (
        await button.evaluate(
          (element) => element === element.ownerDocument.activeElement,
        )
      ) {
        return keyboard.press('Enter');
      }
      await keyboard.press('Tab');
    }
    assert.fail('Tab did not reach the theatre control.');
  }
  return button.click();
}

async function stage(page, name, distance, target) {
  const board = scene(page, name);
  await board.waitFor();
  assert.equal(
    await board.getAttribute('data-theatre-distance'),
    String(distance),
  );
  assert.equal(await board.getAttribute('data-theatre-target'), String(target));
  const next =
    distance === target ? 'match' : distance > target ? 'nearer' : 'farther';
  await assertCue(page, next);
  if (distance === target)
    assert.ok(
      Math.abs((await shadowToOutline(page)) - 1) < 0.05,
      'The cast shadow must fit the painted outline.',
    );
}

async function assertCue(page, expected) {
  const cue = page.locator(`${root} [data-theatre-cue="true"]:visible`);
  assert.equal(await cue.count(), 1);
  assert.equal(await cue.getAttribute('data-theatre-action'), expected);
}

async function openTheatre(page, input) {
  const card = page.locator(invitation);
  await card.locator('img').evaluate((picture) => picture.decode());
  await perform(card, input);
  await stage(page, 'rabbit', 2, 1);
}

async function shadowToOutline(page) {
  // Measure the silhouette itself. The target also has a fixed-width decorative stroke.
  const width = (hook) =>
    page
      .locator(`[data-theatre-${hook}] path`)
      .first()
      .evaluate((shape) => {
        const bounds = shape.getBBox();
        const transform = shape.getScreenCTM();
        return bounds.width * Math.hypot(transform.a, transform.b);
      });
  const [shadow, outline] = await Promise.all([
    width('shadow'),
    width('outline'),
  ]);
  assert.ok(shadow > 0 && outline > 0, 'Expected a visible shadow and target.');
  return shadow / outline;
}

async function play(page, input) {
  const choose = (name) => perform(action(page, name), input);
  const board = page.locator(root);
  const art = board.locator('[data-theatre-art]');
  const widthAtStart = await shadowToOutline(page);
  await choose('match');
  await stage(page, 'rabbit', 2, 1);
  await page.locator(`${root}[data-theatre-retry="true"]`).waitFor();
  assert.ok(Math.abs((await shadowToOutline(page)) - widthAtStart) < 0.02);
  await choose('nearer');
  await stage(page, 'rabbit', 1, 1);
  assert.equal(
    await page.locator(`${root}[data-theatre-retry="true"]`).count(),
    0,
  );
  assert.ok(
    (await shadowToOutline(page)) > widthAtStart,
    'Bringing the lantern nearer must enlarge the rabbit.',
  );
  await choose('match');

  await stage(page, 'leaf', 2, 3);
  const leaf = await shadowToOutline(page);
  await choose('farther');
  await stage(page, 'leaf', 3, 3);
  assert.ok(
    (await shadowToOutline(page)) < leaf,
    'Moving the lantern farther away must shrink the leaf.',
  );
  await choose('match');

  await stage(page, 'bird', 3, 2);
  const bird = await shadowToOutline(page);
  await choose('nearer');
  await stage(page, 'bird', 2, 2);
  assert.ok((await shadowToOutline(page)) > bird);
  await choose('match');
  await scene(page, 'curtain').waitFor();
  await assertCue(page, 'pull');
  await art.evaluate((picture) => picture.decode());
  const before = await art.getAttribute('src');
  await choose('pull');
  await scene(page, 'applause').waitFor();
  assert.equal(
    await board.locator('[data-theatre-cue="true"]:visible').count(),
    0,
  );
  await art.evaluate((picture) => picture.decode());
  assert.ok(
    before !== (await art.getAttribute('src')),
    'Pulling the cord must reveal a different painting.',
  );
  await choose('home');
  await page.locator(invitation).waitFor();
}

test('Pip’s Shadow Theatre plays offline and leaves the saved expedition intact', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'ig-theatre-'));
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
  const remoteRequests = [];
  async function offlineFile(url, input) {
    const context = await browser.newContext({
      offline: true,
      hasTouch: input === 'touch',
      reducedMotion: 'reduce',
      viewport: { width: input === 'mouse' ? 1000 : 360, height: 760 },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => {
      if (/^(https?|wss?):/.test(request.url()))
        remoteRequests.push(request.url());
    });
    await page.goto(url);
    return page;
  }

  // Open the ordinary harbour screen, then prepare a genuine downloadable story save.
  const setup = await offlineFile(game, 'mouse');
  await openTheatre(setup, 'mouse');
  await action(setup, 'home').click();
  assert.equal(
    await setup.locator('[data-flight-code]').textContent(),
    'IG1-H-0-D',
  );
  await setup.locator('[data-flight-open]').setInputFiles({
    name: 'synthetic-map.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(threeBeaconMap),
  });
  await assertThreeBeacons(setup);
  const downloading = setup.waitForEvent('download');
  await setup.locator('[data-flight-save]').click();
  await (await downloading).saveAs(saved);
  await setup.context().close();
  const original = await readFile(saved);
  const url = pathToFileURL(saved).href;
  const titles = [];

  for (const [locale, input] of [
    ['el-GR', 'touch'],
    ['en-GB', 'mouse'],
    ['de-DE', 'keyboard'],
  ]) {
    await t.test(`${locale} / ${input}`, async () => {
      let page = await offlineFile(url, input);
      try {
        await assertThreeBeacons(page);
        await page.locator('.portable-language select').selectOption(locale);
        await openTheatre(page, input);
        const board = page.locator(root);
        titles.push(await board.getByRole('heading', { level: 2 }).innerText());
        const clipped = await board
          .locator('button:visible')
          .evaluateAll((buttons) =>
            buttons
              .filter((button) => {
                const box = button.getBoundingClientRect();
                return (
                  box.left < 0 ||
                  box.right >
                    button.ownerDocument.documentElement.clientWidth + 1 ||
                  box.height < 24 ||
                  box.width < 24
                );
              })
              .map((button) => button.textContent),
          );
        assert.deepEqual(clipped, []);
        await perform(action(page, 'nearer'), input);
        await perform(action(page, 'home'), input);
        await assertThreeBeacons(page);

        await openTheatre(page, input);
        await perform(action(page, 'nearer'), input);
        await perform(action(page, 'match'), input);
        await stage(page, 'leaf', 2, 3);
        await page.context().close();
        page = await offlineFile(url, input);
        await assertThreeBeacons(page);
        await page.locator('.portable-language select').selectOption(locale);
        await openTheatre(page, input);
        await play(page, input);
        await assertThreeBeacons(page);
        assert.equal(
          await page.locator('[data-flight-code]').textContent(),
          threeBeaconMap,
        );
        await openTheatre(page, input);
        await perform(action(page, 'home'), input);
        await assertThreeBeacons(page);
        assert.deepEqual(await readFile(saved), original);
      } finally {
        await page.context().close();
      }
    });
  }
  assert.equal(new Set(titles).size, 3);
  assert.deepEqual(errors, []);
  assert.deepEqual(remoteRequests, []);
});
