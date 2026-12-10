import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  assertThreeBeacons,
  followCue,
  playFromThreeBeacons,
  returnHome,
  startSideTrip,
  threeBeaconMap,
} from './gulls-side-trip.mjs';

const game = new URL(
  '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
  import.meta.url,
);

test('the offline gull side trip preserves an unfinished three-beacon flight', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'ig-portable-map-'));
  const storyFile = join(directory, 'three-beacon-story.html');
  t.after(async () => {
    await rm(storyFile, { force: true });
    await rmdir(directory);
  });
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
  });
  t.after(() => browser.close());
  const remoteRequests = [];
  const errors = [];
  async function openFile(url) {
    const context = await browser.newContext({
      offline: true,
      hasTouch: true,
      viewport: { width: 360, height: 740 },
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => {
      if (/^(https?|wss?):/.test(request.url()))
        remoteRequests.push(request.url());
    });
    await page.goto(url);
    return page;
  }

  // Fixture setup only. Each walkthrough below starts by opening the saved game itself.
  const setup = await openFile(game.href);
  await setup.locator('[data-flight-open]').setInputFiles({
    name: 'synthetic-map.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(threeBeaconMap),
  });
  await assertThreeBeacons(setup);
  const download = setup.waitForEvent('download');
  await setup.locator('[data-flight-save]').click();
  const save = await download;
  assert.equal(
    save.suggestedFilename(),
    `Infinity-Galaxy-${threeBeaconMap}.html`,
  );
  await save.saveAs(storyFile);
  await setup.context().close();
  const original = await readFile(storyFile);
  const storyUrl = pathToFileURL(storyFile).href;
  const greek = await openFile(storyUrl);
  const finished = await playFromThreeBeacons(greek, {
    touch: true,
    assertSaved: async () =>
      assert.deepEqual(await readFile(storyFile), original),
    reopenMap: async (oldPage) => {
      await oldPage.context().close();
      return openFile(storyUrl);
    },
  });
  await finished.context().close();
  assert.deepEqual(await readFile(storyFile), original);

  for (const [locale, label] of [
    ['el-GR', 'Παίξε με τους γλάρους'],
    ['en-GB', 'Play with the gulls'],
    ['de-DE', 'Spiel mit den Möwen'],
  ]) {
    await t.test(
      `pictured controls fit the narrow ${locale} map and crossing`,
      async () => {
        const page = await openFile(storyUrl);
        try {
          await page.locator('.portable-language select').selectOption(locale);
          const invitation = page.getByRole('button', {
            name: label,
            exact: true,
          });
          await invitation.waitFor();
          await assertTargetsFit(
            page,
            '[data-gulls-play], [data-expedition-next]',
          );
          await startSideTrip(page, true);
          await assertTargetsFit(
            page,
            '[data-gulls-home], [data-gulls-cue], [data-gulls-action]',
          );
          await followCue(page, 'north', true);
          await returnHome(page, true);
          await assertThreeBeacons(page);
        } finally {
          await page.context().close();
        }
      },
    );
  }
  assert.deepEqual(remoteRequests, []);
  assert.deepEqual(errors, []);
});

async function assertTargetsFit(page, selector) {
  const sizes = await page.locator(selector).evaluateAll((buttons) =>
    buttons.map((button) => {
      const box = button.getBoundingClientRect();
      return [box.left, box.right, box.width, box.height];
    }),
  );
  assert.ok(sizes.length > 0);
  for (const [left, right, width, height] of sizes) {
    assert.ok(
      left >= 0 && right <= 360 && width >= 24 && height >= 24,
      `Target ${selector} is clipped or too small: ${[left, right, width, height]}`,
    );
  }
  assert.equal(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
    true,
  );
}
