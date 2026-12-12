import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import test from 'node:test';
import { chromium } from 'playwright-core';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = new URL(
  '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
  import.meta.url,
);
const boards = [
  {
    story: 'wind-post',
    picture: '.wind-balloon',
    controls: ['[data-wind="drift"]'],
    changed: '.wind-post[data-column="0"]',
    property: 'left',
  },
  {
    story: 'dew-garden',
    picture: '.dew-fill',
    controls: ['[data-vessel="0"]', '[data-vessel="1"]'],
    changed: '[data-amounts="2,3,0"]',
    property: 'height',
  },
  {
    story: 'canal-bookshop',
    picture: '.canal-water',
    controls: ['[data-canal-action="lower"]'],
    changed: '[data-canal-level="0"]',
    property: 'y',
  },
];

test('story actions respect the saved flight and device motion settings', async (t) => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
  });
  t.after(() => browser.close());
  for (const mode of ['on', 'off', 'device']) {
    await t.test(mode, async () => {
      const context = await browser.newContext({
        offline: true,
        reducedMotion: mode === 'device' ? 'reduce' : 'no-preference',
      });
      try {
        const page = await context.newPage();
        await page.goto(game.href);
        await page.locator('[data-flight-open]').setInputFiles({
          name: 'synthetic.txt',
          mimeType: 'text/plain',
          buffer: Buffer.from(threeBeaconMap),
        });
        await assertThreeBeacons(page);
        const toggle = page.locator('.galaxy-motion-toggle');
        if (
          mode !== 'device' &&
          ((await toggle.getAttribute('aria-pressed')) === 'true') !==
            (mode === 'on')
        )
          await toggle.click();
        for (const board of boards) {
          const card = page.locator(
            '[data-night-story="' + board.story + '"]:visible',
          );
          await card.click();
          const art = page.locator(board.picture).first();
          await art.evaluate((el) => {
            el.dataset.observedMotion = '';
            el.addEventListener('transitionrun', (e) => {
              el.dataset.observedMotion += e.propertyName + ' ';
            });
          });
          for (const control of board.controls)
            await page.locator(control).click();
          await page.locator(board.changed).waitFor();
          const canMove = await art.evaluate((el) => {
            const s = window.getComputedStyle(el);
            return (
              s.transitionProperty !== 'none' &&
              s.transitionDuration.split(',').some((v) => parseFloat(v) > 0)
            );
          });
          assert.equal(
            canMove,
            mode === 'on',
            board.story + ' transition setting',
          );
          if (canMove)
            await page.waitForFunction(
              ({ picture, property }) =>
                document
                  .querySelector(picture)
                  ?.dataset.observedMotion?.split(' ')
                  .includes(property),
              board,
            );
          else assert.equal(await art.getAttribute('data-observed-motion'), '');
          await page.keyboard.press('Escape');
          assert.ok(await card.evaluate((el) => document.activeElement === el));
        }
        await page.locator('[data-night-story="curling-pond"]:visible').click();
        await page.locator('[data-curl-action="send"]').click();
        const stone = page.locator('[data-curl]');
        assert.equal(
          await stone.getAttribute('data-curl-moving'),
          String(mode === 'on'),
        );
        if (mode === 'on')
          await page.locator('[data-curl-moving="false"]').waitFor();
        assert.equal(
          (
            await stone
              .locator('[data-curl-trail="current"]')
              .getAttribute('points')
          ).split(' ').length,
          23,
        );
        await page.keyboard.press('Escape');
        await page
          .locator('[data-night-story="string-puppets"]:visible')
          .click();
        const puppet = (action) =>
          page.locator('[data-puppet-action="' + action + '"]');
        for (let scene = 0; scene < 2; scene++) {
          for (const action of ['near', 'pull', 'release', 'keep'])
            await puppet(action).click();
        }
        await puppet('play').click();
        const stage = page.locator('[data-puppet-root]');
        if (mode === 'on') {
          await page.locator('[data-puppet-playing="true"]').waitFor();
          await page.locator('[data-puppet-playing="false"]').waitFor();
        } else {
          assert.equal(
            await stage.getAttribute('data-puppet-playing'),
            'false',
          );
          const raised = page.locator(
            '[data-puppet-kept="0"] [data-puppet-doll]',
          );
          assert.equal(await raised.getAttribute('data-puppet-pull'), '26');
          await stage.evaluate(
            () =>
              new Promise((resolve) =>
                window.requestAnimationFrame(() =>
                  window.requestAnimationFrame(resolve),
                ),
              ),
          );
          assert.equal(await raised.getAttribute('data-puppet-pull'), '26');
          await puppet('play').click();
          assert.equal(await raised.getAttribute('data-puppet-pull'), '0');
        }
        await page.keyboard.press('Escape');
        await assertThreeBeacons(page);
        assert.equal(
          await page.locator('[data-flight-code]').textContent(),
          threeBeaconMap,
        );
      } finally {
        await context.close();
      }
    });
  }
});
