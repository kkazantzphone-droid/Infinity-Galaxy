import assert from 'node:assert/strict';
import { chimes } from '../chimes-route.mjs';
import { fox } from '../paper-fox-route.mjs';
import { pinecones } from '../pinecone-route.mjs';
import { pottery } from '../pottery-wheel-route.mjs';
import { sails } from '../sail-route.mjs';
import { beaverFerry } from './beaver-ferry.mjs';
import { fossilBeach } from './fossil-beach.mjs';
import { kites } from './kite-meadow.mjs';
import { picnicBaskets } from './picnic-baskets.mjs';
import { rainwheel } from './rainwheel.mjs';
import { theatre } from './theatre.mjs';
import { woodlandCamera } from './woodland-camera.mjs';

const stamp = (page, size) => page.locator(`[data-cloudwhale-stamp="${size}"]`);
const orchard = (page, stage) =>
  page.locator(`[data-orchard-stage="${stage}"]`);
const tool = (page, action) =>
  page.locator(`[data-orchard-action="${action}"]`);
const bell = (page, note) => page.locator(`[data-choir-bell="${note}"]`);
const choir = (page, round, matched) =>
  page.locator(
    `[data-firefly-choir][data-choir-round="${round}"][data-choir-progress="${matched}"]`,
  );

export const boards = {
  'pottery-wheel': pottery,
  'paper-fox': fox,
  'pinecone-alley': pinecones,
  'sail-loft': sails,
  'beaver-ferry': beaverFerry,
  'harbour-chimes': chimes,
  'picnic-baskets': picnicBaskets,
  'fossil-beach': fossilBeach,
  'woodland-camera': woodlandCamera,
  rainwheel,
  'kite-meadow': kites,
  'shadow-theatre': theatre,
  'moon-moth': {
    root: '[data-moth-placed]',
    home: '[data-moth-placed] [data-night-home]',
    async start(page) {
      await page.locator('[data-moth-placed="0"]').waitFor();
      await page.locator('[data-moth-square="2"][data-guide="true"]').waitFor();
      assert.equal(
        await page.locator('[data-moth-square][data-guide="true"]').count(),
        1,
      );
    },
    async wrong(page, press) {
      await press(page.locator('[data-moth-square="0"]'));
      await page
        .locator(
          '[data-moth-placed="0"] [data-moth-square="0"][data-miss="true"]',
        )
        .waitFor();
      await page.locator('[data-moth-square="2"][data-guide="true"]').waitFor();
    },
    async first(page, press) {
      await press(page.locator('[data-moth-square="2"]'));
      await page.locator('[data-moth-placed="1"]').waitFor();
    },
    async finish(page, press) {
      const picture = page.locator('.moth-scene img');
      const garden = await picture.getAttribute('src');
      await press(page.locator('[data-moth-square="3"]'));
      await page.locator('[data-moth-placed="2"]').waitFor();
      await press(page.locator('[data-moth-square="7"]'));
      await page
        .locator('[data-moth-placed="3"] [data-moth-complete] [role="status"]')
        .waitFor();
      await picture.evaluate((img) => img.decode());
      assert.ok(
        garden !== (await picture.getAttribute('src')),
        'Expected the flowering garden painting.',
      );
    },
  },
  'cloudwhale-post': {
    root: '[data-cloudwhale-board]',
    home: '[data-cloudwhale-home]',
    async start(page) {
      await page
        .locator('[data-cloudwhale-board] [data-recipient="0"]')
        .waitFor();
      await stamp(page, 1).and(page.locator('[data-guided="true"]')).waitFor();
      assert.equal(await page.locator('.cw-applied').count(), 0);
    },
    async wrong(page, press) {
      await press(stamp(page, 4));
      await page.locator('[data-cloudwhale-feedback="retry"]').waitFor();
      assert.equal(await page.locator('.cw-applied').count(), 0);
    },
    async first(page, press) {
      await press(stamp(page, 1));
      await page.locator('.cw-applied').waitFor();
    },
    async finish(page, press) {
      await press(stamp(page, 2));
      await press(page.locator('[data-cloudwhale-send]'));
      for (const [recipient, pair] of [
        [1, [2, 3]],
        [2, [2, 4]],
      ]) {
        await page.locator(`[data-recipient="${recipient}"]`).waitFor();
        for (const size of pair) await press(stamp(page, size));
        await press(page.locator('[data-cloudwhale-send]'));
      }
      await page
        .locator('[data-cloudwhale-ending] img')
        .evaluate((img) => img.decode());
      await page.locator('[data-cloudwhale-ending] [role="status"]').waitFor();
    },
  },
  'comet-orchard': {
    root: '[data-orchard-stage]',
    home: '[data-orchard-stage] [data-night-home]',
    async start(page) {
      await orchard(page, 'empty').waitFor();
      await tool(page, 'seed').and(page.locator('[data-cue="true"]')).waitFor();
    },
    async wrong(page, press) {
      const feedback = page.locator('.orchard-story-line');
      const before = await feedback.innerText();
      await press(tool(page, 'pick'));
      await orchard(page, 'empty').waitFor();
      assert.notEqual(await feedback.innerText(), before);
    },
    async first(page, press) {
      await press(tool(page, 'seed'));
      await orchard(page, 'planted').waitFor();
    },
    async finish(page, press) {
      for (const [action, stage] of [
        ['water', 'sprout'],
        ['sun', 'bloom'],
        ['bee', 'fruit'],
        ['pick', 'harbour'],
      ]) {
        await press(tool(page, action));
        await orchard(page, stage).waitFor();
      }
      await orchard(page, 'harbour')
        .locator('figure img')
        .evaluate((img) => img.decode());
      assert.equal(await page.locator('.orchard-history li').count(), 5);
    },
  },
  'firefly-choir': {
    root: '[data-firefly-choir]',
    home: '[data-choir-home]',
    async start(page) {
      await choir(page, 1, 0).waitFor();
      await bell(page, 'star')
        .and(page.locator('[data-cued="true"]'))
        .waitFor();
      assert.equal(
        await page.locator('.choir-sound').getAttribute('aria-pressed'),
        'false',
      );
    },
    async wrong(page, press) {
      await press(bell(page, 'leaf'));
      await page.locator('[data-choir-retry="true"]').waitFor();
      await choir(page, 1, 0).waitFor();
    },
    async first(page, press) {
      await press(bell(page, 'star'));
      await choir(page, 2, 0).waitFor();
    },
    async finish(page, press) {
      await press(bell(page, 'moon'));
      await choir(page, 2, 1).waitFor();
      await press(bell(page, 'leaf'));
      await page.locator('[data-choir-retry="true"]').waitFor();
      await press(page.locator('[data-choir-replay]'));
      await choir(page, 2, 1).waitFor();
      await press(bell(page, 'star'));
      await choir(page, 3, 0).waitFor();
      for (const note of ['leaf', 'star', 'moon'])
        await press(bell(page, note));
      await page
        .locator('[data-choir-finished="true"][data-choir-lanterns="3"]')
        .waitFor();
    },
  },
};
