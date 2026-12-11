import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { Buffer } from 'node:buffer';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { chromium } from 'playwright-core';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const profiles = [
  ['el-GR', 'Ιστορίες με εικόνες', 'Πίσω στον χάρτη μου', 360, 740, 'touch'],
  [
    'de-DE',
    'Bildergeschichten',
    'Zurück zu meiner Karte',
    320,
    640,
    'keyboard',
  ],
  ['en-GB', 'Picture stories', 'Back to my map', 1280, 800, 'mouse'],
];
import { playPictureShortcut } from './picture-story-shortcut-route.mjs';
test('picture stories and the original saved map are one action apart', async (t) => {
  const file = process.env.INFINITY_GALAXY_SHORTCUT_HTML
    ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_SHORTCUT_HTML))
    : new URL(
        '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
        import.meta.url,
      );
  const temp = await mkdtemp(join(tmpdir(), 'galaxy-picture-map-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
  });
  t.after(() => browser.close());
  const seed = await browser.newPage({ offline: true });
  await seed.goto(file.href);
  await seed.locator('[data-flight-open]').setInputFiles({
    name: 'Comet.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(threeBeaconMap),
  });
  await assertThreeBeacons(seed);
  const evidence = process.env.INFINITY_GALAXY_SHORTCUT_SCREENSHOTS;
  if (evidence) await mkdir(evidence, { recursive: true });
  for (const [locale, stories, back, width, height, input] of profiles) {
    await t.test(locale + ' / ' + input, async () => {
      await seed.locator('.portable-language select').selectOption(locale);
      const download = seed.waitForEvent('download');
      await seed.locator('[data-flight-save]').click();
      const saved = join(temp, locale + '-Three-beacons.html');
      await (await download).saveAs(saved);
      const before = await readFile(saved);
      const context = await browser.newContext({
        offline: true,
        serviceWorkers: 'block',
        viewport: { width, height },
        hasTouch: input === 'touch',
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      try {
        await page.goto(pathToFileURL(saved).href);
        await assertThreeBeacons(page);
        assert.equal(await page.locator('html').getAttribute('lang'), locale);
        await page.evaluate(() => document.fonts.ready);
        const press =
          input === 'touch'
            ? (c) => c.tap()
            : input === 'keyboard'
              ? keyboardPress
              : (c) => c.click();
        await playPictureShortcut(
          page,
          [stories, back],
          press,
          evidence
            ? (name) =>
                page.screenshot({
                  path: join(evidence, locale + '-' + name + '.png'),
                })
            : undefined,
        );
        assert.equal(
          await page.locator('[data-flight-code]').first().textContent(),
          threeBeaconMap,
        );
        await press(page.locator('[data-expedition-visit="numeria"]:visible'));
        assert.deepEqual(
          await page
            .locator('[data-expedition-sequence] [data-station]')
            .evaluateAll((nodes) => nodes.map((el) => el.dataset.station)),
          ['4', '5', '?', '7', '8'],
        );
        assert.ok(before.equals(await readFile(saved)));
      } finally {
        await context.close();
      }
    });
  }
  await seed.context().close();
});
