import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

async function assertSameChart(page, first, second) {
  assert.equal(
    first.svg,
    second.svg,
    'The same star shapes and coordinates return.',
  );
  if (first.png.equals(second.png)) return;
  const difference = await page.evaluate(
    async (pictures) => {
      async function pixels(base64) {
        const bytes = Uint8Array.from(window.atob(base64), (c) =>
          c.charCodeAt(0),
        );
        const image = await window.createImageBitmap(
          new window.Blob([bytes], { type: 'image/png' }),
        );
        const canvas = new window.OffscreenCanvas(image.width, image.height);
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        image.close();
        return context.getImageData(0, 0, canvas.width, canvas.height);
      }
      const [a, b] = await Promise.all(pictures.map(pixels));
      if (a.width !== b.width || a.height !== b.height)
        return { sameSize: false };
      let changed = 0,
        maximum = 0;
      for (let i = 0; i < a.data.length; i += 4) {
        let delta = 0;
        for (let c = 0; c < 4; c++) {
          delta = Math.max(delta, Math.abs(a.data[i + c] - b.data[i + c]));
        }
        if (delta) changed++;
        maximum = Math.max(maximum, delta);
      }
      return { sameSize: true, changed, maximum, total: a.width * a.height };
    },
    [first.png.toString('base64'), second.png.toString('base64')],
  );
  // Chrome can round a gradient channel by one even with identical SVG and bounds.
  assert.ok(
    difference.sameSize &&
      difference.maximum <= 1 &&
      difference.changed <= Math.ceil(difference.total / 10000),
    JSON.stringify(difference),
  );
}

test('the offline harbour, illustrated star scales and flight controls work in all three languages', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'infinity-galaxy-atlas-'));
  const html = join(directory, 'Infinity-Galaxy.html');
  t.after(async () => {
    await unlink(html).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    await rmdir(directory);
  });
  const builder = fileURLToPath(
    new URL('../../scripts/build-infinity-galaxy.mjs', import.meta.url),
  );
  execFileSync(process.execPath, [builder, directory]);
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  for (const locale of ['el-GR', 'en-GB', 'de-DE']) {
    await t.test(locale, async (languageTest) => {
      const context = await browser.newContext({
        offline: true,
        reducedMotion: 'reduce',
      });
      languageTest.after(() => context.close());
      const page = await context.newPage();
      await page.goto(pathToFileURL(html).href);
      await page.locator('.portable-language select').selectOption(locale);
      assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1);
      assert.equal(
        await page.locator('h1[data-galaxy-heading]:visible').count(),
        1,
      );
      const scene = page.locator('[data-galaxy-current]');
      const interact = page.locator('[data-galaxy-interact]');
      const atlas = page.locator('[data-galaxy-atlas]');
      const travel = (place) =>
        page.locator(`[data-galaxy-landmark="${place}"]`).press('Enter');
      const cargo = page.locator('[data-galaxy-cargo]');
      const beacon = page.locator('[data-galaxy-lit]');
      assert.equal(await scene.getAttribute('lang'), locale);
      assert.equal(
        await scene.getByRole('status').getAttribute('lang'),
        locale,
      );
      assert.equal(await scene.getAttribute('data-galaxy-current'), 'dock');
      assert.equal(await cargo.getAttribute('data-galaxy-cargo'), 'empty');
      assert.equal(await beacon.getAttribute('data-galaxy-lit'), 'false');
      assert.equal(await atlas.isEnabled(), true);
      const motion = scene.locator('.galaxy-motion-toggle');
      assert.equal(await motion.getAttribute('aria-pressed'), 'false');
      assert.equal(await motion.isDisabled(), true);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await scene
        .locator('.galaxy-motion-toggle[aria-pressed="true"]')
        .waitFor();
      assert.equal(
        await scene.evaluate((element) =>
          element
            .getAnimations({ subtree: true })
            .some(
              (animation) =>
                animation.effect?.getTiming().iterations === Infinity,
            ),
        ),
        true,
      );
      await page.locator('[data-galaxy-landmark="moon"]').press('Enter');
      await motion.press('Space');
      assert.equal(await motion.getAttribute('aria-pressed'), 'false');
      assert.equal(
        await scene.evaluate(
          (element) => element.getAnimations({ subtree: true }).length,
        ),
        0,
      );
      const illustrations = scene.locator('.galaxy-painting, .galaxy-ship img');
      assert.equal(await illustrations.count(), 2);
      await illustrations.evaluateAll((images) =>
        Promise.all(
          images.map((image) => {
            if (!(image instanceof window.HTMLImageElement))
              throw new Error('Expected an illustration');
            return image.decode();
          }),
        ),
      );
      await page.locator('[data-galaxy-hotspot="observatory"]').click();
      assert.equal(
        await scene.getAttribute('data-galaxy-current'),
        'observatory',
      );
      await interact.press('Enter');
      assert.equal(await beacon.getAttribute('data-galaxy-lit'), 'false');
      assert.equal(await cargo.getAttribute('data-galaxy-cargo'), 'empty');
      const pilot = scene.locator('[aria-keyshortcuts]');
      await pilot.press('ArrowLeft');
      assert.equal(await scene.getAttribute('data-galaxy-current'), 'moon');
      await pilot.press('Space');
      assert.equal(await cargo.getAttribute('data-galaxy-cargo'), 'spark');
      assert.equal(
        await scene.evaluate(
          (element) => element.getAnimations({ subtree: true }).length,
        ),
        0,
      );
      await motion.press('Enter');
      await travel('dock');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await scene
        .locator('.galaxy-motion-toggle[aria-disabled="true"]')
        .waitFor();
      assert.equal(
        await scene.evaluate(
          (element) => element.getAnimations({ subtree: true }).length,
        ),
        0,
      );
      await travel('dock');
      await interact.press('Enter');
      assert.equal(await cargo.getAttribute('data-galaxy-cargo'), 'lantern');
      const lantern = page.locator('[data-galaxy-lantern] summary');
      await lantern.press('Enter');
      assert.equal(
        await page.locator('[data-galaxy-lantern-spark]:visible').count(),
        10,
      );
      await lantern.press('Enter');
      assert.equal(
        await page.locator('[data-galaxy-lantern-spark]:visible').count(),
        0,
      );
      await travel('observatory');
      await interact.press('Enter');
      assert.equal(await beacon.getAttribute('data-galaxy-lit'), 'true');
      assert.equal(await cargo.getAttribute('data-galaxy-cargo'), 'empty');
      await travel('moon');
      await travel('observatory');
      assert.equal(await beacon.getAttribute('data-galaxy-lit'), 'true');
      await atlas.press('Enter');
      const value = page.locator('[data-atlas-value]');
      const outward = page.locator('[data-atlas-action="out"]');
      const inward = page.locator('[data-atlas-action="in"]');
      const map = page.locator('[data-atlas-map]');
      const marks = map.locator('use[data-atlas-mark]');
      const picture = async () => {
        // Compare the painted chart at the same viewport position on both visits.
        await map.evaluate((svg) =>
          svg.scrollIntoView({ block: 'center', behavior: 'instant' }),
        );
        return {
          svg: await map.evaluate((svg) => svg.outerHTML),
          png: await map.screenshot(),
        };
      };
      const format = new Intl.NumberFormat(locale);
      assert.equal(await value.textContent(), '1');
      const power = page.locator('.atlas-power sup');
      assert.equal(await power.textContent(), '0');
      assert.equal(await inward.isDisabled(), true);
      const pictures = [];
      for (let exponent = 0; exponent <= 18; exponent++) {
        if (exponent > 0) await outward.press('Enter');
        const total = BigInt(`1${'0'.repeat(exponent)}`);
        let weight = 1n;
        while (total > 1_000n * weight) weight *= 1_000n;
        const expectedMarks = Number(total / weight);
        assert.equal(await value.textContent(), format.format(total));
        assert.equal(await power.textContent(), String(exponent));
        assert.equal(
          await map.getAttribute('data-stars-per-mark'),
          String(weight),
        );
        assert.equal(
          await map.getAttribute('data-mark-count'),
          String(expectedMarks),
        );
        assert.equal(await marks.count(), expectedMarks);
        if (expectedMarks >= 100) {
          const fields = map.locator('[data-atlas-field]');
          assert.equal(await fields.count(), 10);
          assert.deepEqual(
            await fields.evaluateAll((items) =>
              items.map(
                (item) => item.querySelectorAll('use[data-atlas-mark]').length,
              ),
            ),
            Array(10).fill(expectedMarks / 10),
          );
        }
        pictures.push(await picture());
      }
      assert.equal(new Set(pictures.map(({ svg }) => svg)).size, 19);
      assert.equal(
        new Set(
          pictures.map(({ png }) =>
            createHash('sha256').update(png).digest('hex'),
          ),
        ).size,
        19,
      );
      assert.equal(await outward.isDisabled(), true);
      await inward.press('Enter');
      await assertSameChart(page, await picture(), pictures[17]);
      await outward.press('Enter');
      await assertSameChart(page, await picture(), pictures[18]);
      await page.setViewportSize({ width: 320, height: 850 });
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '32px';
      });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        true,
      );
      await inward.press('Space');
      assert.equal(await value.textContent(), format.format(10n ** 17n));
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await scene
        .locator('.galaxy-motion-toggle[aria-pressed="true"]')
        .waitFor();
      await inward.press('Enter');
      await motion.press('Space');
      assert.equal(await value.textContent(), format.format(10n ** 16n));
      assert.equal(
        await scene.evaluate(
          (element) => element.getAnimations({ subtree: true }).length,
        ),
        0,
      );
      await page.locator('[data-voyage-launch]').press('Enter');
      const mapControls = page.locator('[data-voyage-board]');
      const rescue = page.locator('[data-voyage-sector]');
      assert.equal(await rescue.getAttribute('data-voyage-position'), '0');
      await mapControls.press('ArrowUp');
      assert.equal(await rescue.getAttribute('data-voyage-position'), '0');
      for (let step = 0; step < 3; step++)
        await mapControls.press('ArrowRight');
      assert.equal(await rescue.getAttribute('data-voyage-collected'), '1');
      await page.locator('[data-flight-code-toggle]').press('Enter');
      const positionCode = await page.locator('[data-flight-code]').innerText();
      await mapControls.press('ArrowRight');
      assert.equal(await rescue.getAttribute('data-voyage-position'), '4');
      await page.locator('[data-flight-code-input]').fill(positionCode);
      await page.locator('[data-flight-code-load]').press('Enter');
      assert.equal(await rescue.getAttribute('data-voyage-position'), '3');
      assert.equal(await rescue.getAttribute('data-voyage-collected'), '1');
    });
  }
});
