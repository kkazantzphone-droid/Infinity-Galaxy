import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright-core';

const portableGame = new URL(
  '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
  import.meta.url,
).href;

test('Comet Orchard plays and rewinds offline in all three languages and preserves the flight', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  for (const [locale, title] of [
    ['el-GR', 'Ο κήπος των κομητών'],
    ['en-GB', 'Comet Orchard'],
    ['de-DE', 'Der Kometengarten'],
  ]) {
    await t.test(locale, async () => {
      const touch = locale === 'el-GR';
      const context = await browser.newContext({
        offline: true,
        hasTouch: touch,
        reducedMotion: 'reduce',
        viewport: { width: touch ? 320 : 900, height: 760 },
      });
      try {
        const page = await context.newPage();
        const errors = [];
        const network = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('request', (request) => {
          if (/^(https?|wss?):/.test(request.url()))
            network.push(request.url());
        });
        await page.goto(portableGame);
        await page.getByRole('combobox').selectOption(locale);
        const enter = page.locator('[data-night-story="comet-orchard"]');
        const click = (button) =>
          touch ? button.tap() : button.press('Enter');
        const action = (name) =>
          click(page.locator(`[data-orchard-action="${name}"]`));
        const stage = async (name) => {
          const article = page.locator(`[data-orchard-stage="${name}"]`);
          await article.waitFor();
          const paint = article.locator('figure img');
          await paint.evaluate((img) => img.decode());
          assert.ok(await paint.evaluate((img) => img.naturalWidth >= 400));
          assert.equal(
            await article.evaluate(
              (board) => board.scrollWidth <= board.clientWidth + 1,
            ),
            true,
          );
          return paint.getAttribute('src');
        };
        const checkpoint = await page
          .locator('[data-flight-code]')
          .textContent();
        await click(enter);
        assert.ok(
          await page
            .getByRole('heading', { name: title, exact: true })
            .isVisible(),
        );
        const pictures = [await stage('empty')];
        await action('pick');
        assert.equal(await stage('empty'), pictures[0]);
        await action('seed');
        pictures.push(await stage('planted'));
        const firstCare = locale === 'de-DE' ? 'sun' : 'water';
        const secondCare = firstCare === 'water' ? 'sun' : 'water';
        await action(firstCare);
        pictures.push(await stage('sprout'));
        await action('bee');
        assert.equal(await stage('sprout'), pictures[2]);
        await click(page.locator('[data-orchard-undo]'));
        assert.equal(await stage('planted'), pictures[1]);
        await action(firstCare);
        await action(secondCare);
        pictures.push(await stage('bloom'));
        await action('bee');
        pictures.push(await stage('fruit'));
        await action('pick');
        pictures.push(await stage('harbour'));
        assert.equal(new Set(pictures).size, 6);
        await click(page.locator('[data-orchard-undo]'));
        assert.equal(await stage('fruit'), pictures[4]);
        await action('pick');
        await click(page.locator('[data-orchard-replay]'));
        assert.equal(await stage('empty'), pictures[0]);
        await action('seed');
        await click(page.locator('[data-orchard-stage] [data-night-home]'));
        assert.ok(await enter.isVisible());
        assert.equal(
          await page.locator('[data-flight-code]').textContent(),
          checkpoint,
        );
        await click(enter);
        assert.equal(await stage('empty'), pictures[0]);
        await page.keyboard.press('Escape');
        await page.locator('dialog[open]').waitFor({ state: 'hidden' });
        assert.equal(
          await page.locator('[data-flight-code]').textContent(),
          checkpoint,
        );
        assert.deepEqual(errors, []);
        assert.deepEqual(network, []);
      } finally {
        await context.close();
      }
    });
  }
});
