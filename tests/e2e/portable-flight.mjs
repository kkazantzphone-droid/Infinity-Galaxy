// Run after node scripts/build-infinity-galaxy.mjs, with an installed Chrome.
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdtemp, readFile, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  assertIslandLanding,
  dockAtIsland,
  findFirstBuoy,
  lighthouseHome,
} from './gulls-route.mjs';

const game = new URL(
  '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
  import.meta.url,
);

test('offline portable play, save, reopen and flight import use the distributed HTML', async (t) => {
  const temp = await mkdtemp(join(tmpdir(), 'infinity-galaxy-portable-'));
  const saved = join(temp, 'synthetic-flight.html');
  const buoySave = join(temp, 'first-buoy.html');
  const dockedSave = join(temp, 'docked.html');
  t.after(async () => {
    for (const file of [saved, buoySave, dockedSave])
      await unlink(file).catch((error) => {
        if (error.code !== 'ENOENT') throw error;
      });
    await rmdir(temp);
  });

  const browser = await chromium.launch({ channel: 'chrome' });
  t.diagnostic('Chrome ' + browser.version());
  t.after(() => browser.close());
  const remoteRequests = [];
  const pageErrors = [];
  async function offlinePage(url) {
    const context = await browser.newContext({ offline: true });
    const page = await context.newPage();
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('request', (request) => {
      if (/^(https?|wss?):/.test(request.url()))
        remoteRequests.push(request.url());
    });
    await page.goto(url);
    await page.locator('[data-galaxy-heading]').waitFor();
    return page;
  }
  const page = await offlinePage(game.href);
  const title = page.locator('[data-galaxy-heading]');
  assert.equal(await page.locator('html').getAttribute('lang'), 'el-GR');
  assert.match(await title.innerText(), /Ο Γαλαξίας του Απείρου/);
  await page.getByRole('combobox').selectOption('de-DE');
  assert.match(await title.innerText(), /Galaxie der Unendlichkeit/);
  await page.getByRole('combobox').selectOption('en-GB');
  assert.match(await title.innerText(), /Infinity Galaxy/);

  await page.locator('[data-galaxy-landmark="moon"]').click();
  await page.locator('[data-galaxy-interact]').click();
  assert.equal(
    await page.locator('[data-flight-code]').textContent(),
    'IG1-H-1-M',
  );
  await page.locator('[data-galaxy-exit]').click();
  await page.getByRole('button', { name: 'Continue flight' }).click();
  assert.equal(
    await page.locator('[data-flight-code]').textContent(),
    'IG1-H-1-M',
  );

  await page.locator('[data-flight-code-toggle]').click();
  await page.locator('[data-flight-code-input]').fill('IG3-T-0-0-0-0-0-0');
  await page.locator('[data-flight-code-load]').click();
  // Import moves keyboard focus to the chapter heading on the next frame.
  await page.locator('[data-tideglass-heading]:focus').waitFor();
  const act = (currentPage, action) =>
    currentPage.locator(`[data-tideglass-action="${action}"]`).press('Enter');
  for (const action of ['sail-2', 'sail-2', 'sail-1', 'add-weight'])
    await act(page, action);

  const savedCode = 'IG3-T-0-0-1-5-1-0';
  assert.equal(
    await page.locator('[data-flight-code]').textContent(),
    savedCode,
  );
  const download = page.waitForEvent('download');
  await page.locator('[data-flight-save]').click();
  const file = await download;
  assert.equal(file.suggestedFilename(), `Infinity-Galaxy-${savedCode}.html`);
  await file.saveAs(saved);
  const savedHtml = await readFile(saved, 'utf8');
  assert.ok(
    savedHtml.startsWith(
      `<!doctype html>\n<!--INFINITY-GALAXY-CHECKPOINT:${savedCode}-->\n`,
    ),
  );
  assert.ok(savedHtml.includes('MIT License'));
  assert.ok(savedHtml.includes('Apache License'));

  const resumed = await offlinePage(pathToFileURL(saved).href);
  assert.equal(await resumed.locator('html').getAttribute('lang'), 'en-GB');
  assert.equal(
    await resumed.locator('[data-flight-code]').textContent(),
    savedCode,
  );
  await act(resumed, 'focus');
  assert.equal(
    await resumed.locator('[data-flight-code]').textContent(),
    savedCode,
  );
  for (const action of ['add-weight', 'add-weight', 'focus', 'short', 'short'])
    await act(resumed, action);
  assert.equal(
    await resumed.locator('[data-flight-code]').textContent(),
    'IG3-T-0-0-2-5-3-0',
  );
  for (const pulse of ['short', 'long', 'short']) await act(resumed, pulse);
  await resumed.locator('[data-tideglass-stage="home"]').waitFor();
  assert.equal(
    await resumed.locator('[data-flight-code]').textContent(),
    'IG3-T-0-0-3-5-3-3',
  );
  await act(resumed, 'open-tin');
  for (const cell of ['1,2', '3,3', '2,1']) {
    await resumed.locator(`[data-treasure-cell="${cell}"]`).click();
    assert.equal(
      await resumed
        .locator(`[data-treasure-cell="${cell}"]`)
        .getAttribute('data-found'),
      'true',
    );
    await resumed.locator('[data-treasure-replay]').click();
  }

  await resumed.locator('[data-flight-open]').setInputFiles({
    name: 'harbour.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('IG1-H-2-D\n'),
  });
  await resumed.locator('[data-galaxy-cargo="lantern"]').waitFor();
  assert.equal(
    await resumed.locator('[data-flight-code]').textContent(),
    'IG1-H-2-D',
  );
  await resumed.locator('[data-flight-open]').setInputFiles(saved);
  await resumed.locator('[data-tideglass-stage="lens"]').waitFor();
  assert.equal(
    await resumed.locator('[data-flight-code]').textContent(),
    savedCode,
  );
  await t.test(
    'a lighthouse save reaches the island across two offline reopens',
    async () => {
      await resumed.locator('[data-flight-open]').setInputFiles({
        name: 'lighthouse.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from(lighthouseHome),
      });
      await resumed.locator('[data-tideglass-stage="home"]').waitFor();
      await findFirstBuoy(resumed);

      async function saveAndReopen(currentPage, destination) {
        const code = await currentPage
          .locator('[data-flight-code]')
          .textContent();
        const downloading = currentPage.waitForEvent('download');
        await currentPage.locator('[data-flight-save]').click();
        const save = await downloading;
        assert.equal(save.suggestedFilename(), `Infinity-Galaxy-${code}.html`);
        await save.saveAs(destination);
        await currentPage.context().close();
        const reopened = await offlinePage(pathToFileURL(destination).href);
        assert.equal(
          await reopened.locator('[data-flight-code]').textContent(),
          code,
        );
        return reopened;
      }

      const atBuoy = await saveAndReopen(resumed, buoySave);
      await dockAtIsland(atBuoy);
      const atIsland = await saveAndReopen(atBuoy, dockedSave);
      await assertIslandLanding(atIsland);
    },
  );
  assert.deepEqual(remoteRequests, []);
  assert.deepEqual(pageErrors, []);
});
