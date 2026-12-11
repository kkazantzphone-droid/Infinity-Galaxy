import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const override = process.env.INFINITY_GALAXY_PICTURE_BOOK_HTML;
const portable = override
  ? pathToFileURL(resolve(override))
  : new URL(
      '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
      import.meta.url,
    );
const profiles = [
  {
    locale: 'el-GR',
    width: 320,
    height: 640,
    input: 'touch',
    label: 'Διάλεξε με εικόνες',
  },
  {
    locale: 'de-DE',
    width: 320,
    height: 640,
    input: 'keyboard',
    label: 'Mit Bildern wählen',
  },
  {
    locale: 'en-GB',
    width: 1280,
    height: 800,
    input: 'mouse',
    label: 'Choose by picture',
  },
];
const bookSelector = 'dialog.picture-book[open]';
const storySelector = 'dialog.night-story-dialog[open]';
const evidence = process.env.INFINITY_GALAXY_PICTURE_BOOK_SCREENSHOTS;

async function focused(control) {
  const actual = await control.evaluate((node) => {
    const active = document.activeElement;
    return active === node
      ? null
      : {
          tag: active?.tagName,
          text: active?.textContent?.trim().slice(0, 75),
          data: { ...active?.dataset },
        };
  });
  assert.equal(
    actual,
    null,
    String(control) + ' current focus ' + JSON.stringify(actual),
  );
}

async function capture(page, name) {
  if (!evidence) return;
  await mkdir(evidence, { recursive: true });
  await page.screenshot({ path: join(evidence, name + '.png') });
}

async function inspectCards(cards) {
  const problems = await cards.evaluateAll(async (nodes) => {
    const errors = [];
    for (const card of nodes) {
      const image = card.querySelector('img'),
        label = card.querySelector('strong');
      await image.decode();
      const box = card.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(label);
      const caption = label.textContent.trim();
      const inside = (r) =>
        r.left >= box.left - 1 &&
        r.right <= box.right + 1 &&
        r.top >= box.top - 1 &&
        r.bottom <= box.bottom + 1;
      if (
        !caption ||
        !image.naturalWidth ||
        box.width < 44 ||
        box.height < 44 ||
        !inside(image.getBoundingClientRect()) ||
        !inside(label.getBoundingClientRect()) ||
        ![...range.getClientRects()].every(inside)
      )
        errors.push(caption);
    }
    return errors;
  });
  assert.deepEqual(
    problems,
    [],
    'Every entire caption and picture belongs inside its button',
  );
}

async function checkCatalogue(page, press) {
  const ordinary = await page
    .locator('[data-night-story]:visible')
    .evaluateAll((ns) => ns.map((n) => n.dataset.nightStory));
  const book = page.locator(bookSelector),
    topics = book.locator('[data-book-topic]');
  const topicIds = await topics.evaluateAll((ns) =>
      ns.map((n) => n.dataset.bookTopic),
    ),
    indexed = [];
  assert.ok(topicIds.length > 1);
  await inspectCards(topics);
  for (const id of topicIds) {
    const topic = book.locator('[data-book-topic="' + id + '"]');
    const coverPicture = await topic.locator('img').getAttribute('src');
    await press(topic);
    const stories = book.locator('[data-book-story]');
    await stories.first().waitFor();
    assert.ok(
      (await stories.first().locator('img').getAttribute('src')) ===
        coverPicture,
      'Opening a book shows the picture the child touched first',
    );
    assert.equal(
      await book.locator('.picture-book-pages').evaluate((n) => n.scrollTop),
      0,
    );
    await inspectCards(stories);
    indexed.push(
      ...(await stories.evaluateAll((ns) =>
        ns.map((n) => n.dataset.bookStory),
      )),
    );
    await page.keyboard.press('Escape');
    await topic.waitFor();
    await focused(topic);
  }
  assert.deepEqual(indexed.sort(), ordinary.sort());
  assert.equal(new Set(indexed).size, indexed.length);
  assert.ok(
    await book
      .locator('.picture-book-pages')
      .evaluate((n) => n.scrollWidth <= n.clientWidth + 1),
  );
}

async function openAndReturn(page, press, topicId, requested, screen) {
  const book = page.locator(bookSelector),
    topic = book.locator('[data-book-topic="' + topicId + '"]');
  await press(topic);
  await focused(book.locator('h2'));
  const cards = book.locator('[data-book-story]'),
    card = requested
      ? book.locator('[data-book-story="' + requested + '"]')
      : cards.last();
  await card.waitFor();
  const scroller = book.locator('.picture-book-pages');
  if (!requested) await card.scrollIntoViewIfNeeded();
  const scroll = await scroller.evaluate((n) => n.scrollTop);
  if (!requested && page.viewportSize().width <= 320)
    assert.ok(scroll > 0, 'Last craft story requires real internal scrolling');
  await capture(page, screen);
  const activation = await card.evaluateHandle((button) => {
    const position = { scroll: null };
    button.addEventListener(
      'click',
      () => {
        position.scroll = button.closest('.picture-book-pages').scrollTop;
      },
      { capture: true, once: true },
    );
    return position;
  });
  await press(card);
  const departure = await activation.evaluate((position) => position.scroll);
  await activation.dispose();
  assert.equal(typeof departure, 'number');
  const story = page.locator(storySelector);
  await story.waitFor();
  assert.equal(
    await story.getByRole('heading').first().innerText(),
    await card.locator('strong').innerText(),
  );
  await page.keyboard.press('Escape');
  await story.waitFor({ state: 'hidden' });
  await focused(card);
  assert.ok(
    Math.abs((await scroller.evaluate((n) => n.scrollTop)) - departure) < 2,
  );
  if (!requested) {
    const close = book.locator('[data-book-close]');
    await page.keyboard.press('Tab');
    await focused(close);
    await page.keyboard.press('Shift+Tab');
    await focused(card);
  }
  await page.keyboard.press('Escape');
  await topic.waitFor();
  await focused(topic);
}

async function exitBook(page, opener) {
  await page.keyboard.press('Escape');
  await page.locator(bookSelector).waitFor({ state: 'hidden' });
  await focused(opener);
}

test('picture book opens from the new Windows title without creating a ship', async (t) => {
  const temp = await mkdtemp(join(tmpdir(), 'galaxy-title-picture-book-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const desktop = join(temp, 'title.html');
  execFileSync(process.execPath, [
    fileURLToPath(new URL('../../desktop/build-game.mjs', import.meta.url)),
    desktop,
  ]);
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
  });
  t.after(() => browser.close());
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1280, height: 800 },
  });
  await page.goto(pathToFileURL(desktop).href);
  await page.locator('[data-desktop-locale]').selectOption('en-GB');
  const slots = () =>
    page.evaluate(() =>
      Object.keys(window.localStorage).filter((k) => k.includes('.flight.v1.')),
    );
  const before = await slots();
  const ordinary = page.locator('[data-night-story]:visible').first();
  await ordinary.click();
  await page.locator(storySelector).waitFor();
  await page.keyboard.press('Escape');
  await focused(ordinary);
  const opener = page.locator('[data-picture-book]:visible');
  await opener.click();
  await openAndReturn(
    page,
    (c) => c.click(),
    'journey',
    'clockwork-carousel',
    'title-cover',
  );
  await exitBook(page, opener);
  assert.deepEqual(await slots(), before);
  for (const locale of ['el-GR', 'de-DE']) {
    const zoom = await browser.newContext({
      offline: true,
      hasTouch: true,
      viewport: { width: 160, height: 340 },
      deviceScaleFactor: 2,
    });
    try {
      const title = await zoom.newPage();
      await title.goto(pathToFileURL(desktop).href);
      await title.locator('[data-desktop-locale]').selectOption(locale);
      await title.reload();
      const gulls = title.locator('[data-gulls-play]:visible');
      const point = await gulls.evaluate(async (button) => {
        await button.querySelector('img').decode();
        const r = button.getBoundingClientRect();
        const x = r.x + r.width / 2,
          y = r.y + r.height / 2;
        return {
          x,
          y,
          visible:
            r.top >= 0 &&
              r.bottom <= window.innerHeight &&
            button.contains(document.elementFromPoint(x, y)),
            scroll: window.scrollY,
        };
      });
      assert.equal(point.scroll, 0);
      assert.equal(point.visible, true);
      await title.touchscreen.tap(point.x, point.y);
      await title.locator('[data-gulls-home]').tap();
      await focused(gulls);
      assert.equal(
        await title
          .locator('[data-desktop-slot][data-slot-kind="empty"]')
          .count(),
        3,
      );
    } finally {
      await zoom.close();
    }
  }
});

for (const { locale, width, height, input, label } of profiles) {
  test(
    'picture book keeps every card and returns to a cold map in ' + locale,
    async (t) => {
      const temp = await mkdtemp(join(tmpdir(), 'galaxy-map-picture-book-'));
      t.after(() => rm(temp, { recursive: true, force: true }));
      const browser = await chromium.launch({
        channel: 'chrome',
        args: ['--mute-audio'],
      });
      t.after(() => browser.close());
      const seed = await browser.newPage({ offline: true });
      await seed.goto(portable.href);
      await seed.locator('.portable-language select').selectOption(locale);
      const first = seed.locator('[data-night-story]:visible').first();
      await first.click();
      await seed.locator(storySelector).waitFor();
      await seed.keyboard.press('Escape');
      await focused(first);
      await seed.locator('[data-flight-open]').setInputFiles({
        name: 'Comet.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from(threeBeaconMap),
      });
      await assertThreeBeacons(seed);
      const pending = seed.waitForEvent('download');
      await seed.locator('[data-flight-save]:visible').click();
      const saved = join(temp, 'Comet.html');
      await (await pending).saveAs(saved);
      const before = await readFile(saved);
      await seed.context().close();

      const context = await browser.newContext({
        offline: true,
        serviceWorkers: 'block',
        reducedMotion: 'reduce',
        viewport: { width, height },
        hasTouch: input === 'touch',
      });
      const page = await context.newPage();
      await page.goto(pathToFileURL(saved).href);
      await assertThreeBeacons(page);
      const press =
        input === 'keyboard'
          ? keyboardPress
          : input === 'touch'
            ? (c) => c.tap()
            : (c) => c.click();
      const shortcut = page.locator('[data-picture-stories]'),
        opener = page.locator('[data-picture-book]:visible');
      await page.evaluate(() => document.fonts.ready);
      if (input === 'keyboard') {
        const limit =
          (await page.locator('button,select,[tabindex]').count()) + 3;
        for (
          let i = 0;
          i < limit &&
          !(await shortcut.evaluate((n) => n === document.activeElement));
          i++
        )
          await page.keyboard.press('Tab');
        await focused(shortcut);
      }
      const mapY = await page.evaluate(() => window.scrollY);
      await press(shortcut);
      await focused(page.locator('[data-night-story]:visible').first());
      assert.ok((await opener.innerText()).includes(label));
      await press(opener);
      const book = page.locator(bookSelector);
      await focused(book.locator('h2'));
      await capture(page, locale + '-sections');
      await checkCatalogue(page, press);
      await openAndReturn(page, press, 'craft', null, locale + '-last-craft');
      await openAndReturn(
        page,
        press,
        'journey',
        'clockwork-carousel',
        locale + '-journey',
      );
      await exitBook(page, opener);
      const backToMap = page.locator('[data-stories-back]');
      if (input === 'keyboard') {
        await page.keyboard.press('Enter');
        await book.waitFor();
        await page.evaluate(
          () =>
            new Promise((done) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(done),
              ),
            ),
        );
        await book.locator('[data-book-topic]').first().waitFor();
        await focused(book.locator('h2'));
        await exitBook(page, opener);
        // The native dialog can deliver its close event after the next key.
        // Advance as soon as the opener regains focus and check again after paint.
        await page.keyboard.press('Tab');
        await focused(backToMap);
        await page.keyboard.press('Enter');
      } else await press(backToMap);
      await focused(shortcut);
      assert.ok(
        Math.abs((await page.evaluate(() => window.scrollY)) - mapY) < 4,
      );
      await page.keyboard.press('Tab');
      await page.evaluate(
        () =>
          new Promise((done) =>
            window.requestAnimationFrame(() =>
              window.requestAnimationFrame(done),
            ),
          ),
      );
      await focused(page.locator('[data-gulls-play]:visible'));
      await assertThreeBeacons(page);
      assert.equal(
        await page.locator('[data-flight-code]').textContent(),
        threeBeaconMap,
      );
      const again = page.waitForEvent('download');
      await page.locator('[data-flight-save]:visible').click();
      assert.ok(before.equals(await readFile(await (await again).path())));
      assert.ok(before.equals(await readFile(saved)));
    },
  );
}
