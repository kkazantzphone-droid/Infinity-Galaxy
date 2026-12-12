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

const game = process.env.INFINITY_GALAXY_KITE_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_KITE_HTML)).href
  : new URL(
      '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
      import.meta.url,
    ).href;
const card = (page) => page.locator('[data-night-story="kite-meadow"]:visible');
const meadow = (page) => page.locator('[data-kite-meadow]');
const button = (page, action) =>
  meadow(page).locator(`[data-kite-action="${action}"]`);
const home = (page) => button(page, 'home');
const swap = (page, left) => meadow(page).locator(`[data-kite-swap="${left}"]`);

// Check the lines a player sees, including where each end meets its own picture.
async function checkStrings(page, order, crossings, phase = 'sorting') {
  const board = meadow(page);
  await board
    .and(
      page.locator(`[data-kite-phase="${phase}"][data-kite-order="${order}"]`),
    )
    .waitFor();
  const lines = await board.evaluate((element) => {
    function screenPoint(line, x, y) {
      const local = line.ownerSVGElement.createSVGPoint();
      local.x = x.baseVal.value;
      local.y = y.baseVal.value;
      const point = local.matrixTransform(line.getScreenCTM());
      return { x: point.x, y: point.y };
    }
    return Array.from(
      element.querySelectorAll('line[data-kite-line]'),
      (line) => {
        const id = Number(line.dataset.kiteLine);
        const kite = element.querySelector(`[data-kite-id="${id}"]`);
        const reel = element.querySelector(`[data-kite-reel="${id}"]`);
        function tied(point, picture, knot) {
          const box = picture.getBoundingClientRect();
          const tie = knot.getBoundingClientRect();
          return (
            box.width > 0 &&
            box.height > 0 &&
            tie.width > 0 &&
            tie.height > 0 &&
            Math.abs(point.x - (tie.x + tie.width / 2)) < 1 &&
            Math.abs(point.y - (tie.y + tie.height / 2)) < 1 &&
            point.x >= box.left - 1 &&
            point.x <= box.right + 1
          );
        }
        const start = screenPoint(line, line.x1, line.y1);
        const end = screenPoint(line, line.x2, line.y2);
        const style = line.ownerDocument.defaultView.getComputedStyle(line);
        const silhouette = kite.querySelector('path').getAttribute('d');
        return {
          id,
          start,
          end,
          silhouette,
          matchingEmblem:
            silhouette ===
            reel.querySelector('svg').querySelector('path').getAttribute('d'),
          tied:
            tied(
              start,
              kite,
              element.querySelector(`[data-kite-knot="${id}"]`),
            ) &&
            tied(end, reel, element.querySelector(`[data-reel-knot="${id}"]`)),
          drawn:
            style.stroke !== 'none' &&
            Number.parseFloat(style.strokeWidth) > 0 &&
            Number(style.opacity) > 0,
        };
      },
    );
  });
  assert.deepEqual(
    lines
      .slice()
      .sort((a, b) => a.start.x - b.start.x)
      .map((line) => line.id),
    [0, 1, 2, 3],
  );
  assert.deepEqual(
    lines
      .slice()
      .sort((a, b) => a.end.x - b.end.x)
      .map((line) => line.id),
    order,
  );
  assert.equal(new Set(lines.map((line) => line.silhouette)).size, 4);
  for (const line of lines) {
    assert.ok(
      line.drawn && line.tied && line.start.y < line.end.y,
      'Expected a visible string tied to kite and reel ' + line.id,
    );
    assert.ok(
      line.matchingEmblem,
      'The reel must carry the silhouette of kite ' + line.id,
    );
    if (!crossings)
      assert.ok(
        Math.abs(line.start.x - line.end.x) < 1,
        'Expected a vertical string.',
      );
  }
  const side = (a, b, p) =>
    (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  const straddles = (line, other) =>
    side(line.start, line.end, other.start) *
      side(line.start, line.end, other.end) <
    0;
  const pairs = lines.flatMap((line, i) =>
    lines
      .slice(i + 1)
      .filter((other) => straddles(line, other) && straddles(other, line)),
  );
  assert.equal(pairs.length, crossings, 'Visible string intersections');
  assert.equal(
    await board.getAttribute('data-kite-crossings'),
    String(crossings),
  );
}

async function cue(control) {
  assert.equal(
    await control.page().locator('[data-kite-cue="true"]:visible').count(),
    1,
  );
  assert.equal(await control.getAttribute('data-kite-cue'), 'true');
}

async function firstSwap(page, input) {
  await checkStrings(page, [2, 0, 3, 1], 3);
  await cue(swap(page, 0));
  await choose(swap(page, 0), input);
  await checkStrings(page, [0, 2, 3, 1], 2);
}

async function untangle(page, input) {
  await checkStrings(page, [2, 0, 3, 1], 3);
  const board = meadow(page);
  const art = board.locator('[data-kite-art]');
  await art.evaluate((picture) => picture.decode());
  const initialArt = await art.getAttribute('src');
  await choose(swap(page, 1), input);
  await checkStrings(page, [2, 3, 0, 1], 4);
  assert.equal(await board.getAttribute('data-kite-retry'), 'true');
  await cue(button(page, 'undo'));
  await choose(button(page, 'undo'), input);
  await firstSwap(page, input);
  await cue(swap(page, 2));
  await choose(swap(page, 2), input);
  await checkStrings(page, [0, 2, 1, 3], 1);
  await cue(swap(page, 1));
  await choose(swap(page, 1), input);
  await checkStrings(page, [0, 1, 2, 3], 0, 'straight');
  await board.and(page.locator('[data-kite-phase="flying"]')).waitFor();
  await art.evaluate((picture) => picture.decode());
  assert.ok(
    initialArt !== (await art.getAttribute('src')),
    'Expected a distinct painting of the kites in flight.',
  );
  // The keyboard and touch runs return straight from the finale. Also exercise replay by mouse.
  if (input === 'mouse') {
    await choose(button(page, 'replay'), input);
    await checkStrings(page, [2, 0, 3, 1], 3);
  }
}

async function choose(button, input) {
  if (input === 'touch') return button.tap();
  if (input === 'mouse') return button.click();
  const keyboard = button.page().keyboard;
  const limit = await tabBudget(button.page());
  for (let steps = 0; steps < limit; steps++) {
    if (await button.evaluate((el) => el === el.ownerDocument.activeElement)) {
      return keyboard.press('Enter');
    }
    await keyboard.press('Tab');
  }
  assert.fail('Tab could not reach ' + button);
}

async function openMeadow(page, input) {
  const invitation = card(page);
  assert.ok((await invitation.innerText()).trim());
  await invitation.locator('img').evaluate((picture) => picture.decode());
  await choose(invitation, input);
  await meadow(page).waitFor();
}

test('Nori’s Kite Meadow can be untangled offline without changing the saved flight', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'ig-kite-meadow-'));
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
  const errors = [],
    remote = [];
  async function offlineFile(url, input) {
    const context = await browser.newContext({
      offline: true,
      reducedMotion: 'reduce',
      hasTouch: input === 'touch',
      viewport: { width: input === 'mouse' ? 1000 : 360, height: 740 },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('request', (req) => {
      if (/^(https?|wss?):/.test(req.url())) remote.push(req.url());
    });
    await page.goto(url);
    return page;
  }
  const harbour = await offlineFile(game, 'mouse');
  await openMeadow(harbour, 'mouse');
  await home(harbour).click();
  await card(harbour).waitFor();
  assert.equal(
    await harbour.locator('[data-flight-code]').textContent(),
    'IG1-H-0-D',
  );

  // Fixture creation only. Every saved-map playthrough starts by opening the downloaded HTML.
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
  const savedUrl = pathToFileURL(saved).href;
  const original = await readFile(saved);
  const titles = [];

  for (const [locale, input] of [
    ['el-GR', 'touch'],
    ['en-GB', 'mouse'],
    ['de-DE', 'keyboard'],
  ]) {
    await t.test(`${locale} / ${input}`, async () => {
      let page = await offlineFile(savedUrl, input);
      async function fromMap() {
        await assertThreeBeacons(page);
        await page.locator('.portable-language select').selectOption(locale);
        await openMeadow(page, input);
        assert.equal(await meadow(page).getAttribute('lang'), locale);
      }
      try {
        await fromMap();
        titles.push(
          await meadow(page).getByRole('heading', { level: 2 }).innerText(),
        );
        const clipped = await meadow(page)
          .locator('button:visible')
          .evaluateAll((buttons) =>
            buttons
              .filter((button) => {
                const box = button.getBoundingClientRect();
                return (
                  box.left < 0 ||
                  box.right >
                    button.ownerDocument.documentElement.clientWidth + 1 ||
                  box.width < 24 ||
                  box.height < 24
                );
              })
              .map(
                (button) =>
                  button.getAttribute('aria-label') || button.textContent,
              ),
          );
        assert.deepEqual(clipped, []);
        await firstSwap(page, input);
        await choose(home(page), input);
        await card(page).waitFor();

        await fromMap();
        await firstSwap(page, input);
        await page.context().close();
        page = await offlineFile(savedUrl, input);
        await fromMap();
        await untangle(page, input);
        await choose(home(page), input);
        await assertThreeBeacons(page);
        assert.equal(
          await page.locator('[data-flight-code]').textContent(),
          threeBeaconMap,
        );
        assert.ok(
          original.equals(await readFile(saved)),
          'The downloaded story file changed.',
        );
      } finally {
        await page.context().close();
      }
    });
  }
  assert.equal(new Set(titles).size, 3);
  assert.deepEqual(errors, []);
  assert.deepEqual(remote, []);
});
