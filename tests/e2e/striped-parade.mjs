import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  enterParade,
  leaveParade,
  firstPin,
  finishParade,
  replayParade,
} from './striped-parade-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = process.env.INFINITY_GALAXY_PARADE_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_PARADE_HTML))
  : new URL(
      '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
      import.meta.url,
    );

async function keyboardPress(control) {
  const page = control.page();
  const limit =
    (await page.locator('button,select,input,[tabindex]').count()) + 4;
  for (let i = 0; i < limit; i++) {
    if (await control.evaluate((el) => el === el.ownerDocument.activeElement)) {
      await page.keyboard.press('Space');
      return;
    }
    await page.keyboard.press('Tab');
  }
  assert.fail('Tab could not reach ' + control);
}

async function slideScreen(page, input, press) {
  const rail = page.locator('.nyla input');
  await rail.scrollIntoViewIfNeeded();
  const box = await rail.boundingBox();
  assert.ok(box);
  const y = box.y + box.height / 2,
    middle = box.x + box.width / 2,
    end = box.x + box.width - 7;
  if (input === 'mouse') {
    await page.mouse.move(middle, y);
    await page.mouse.down();
    await page.mouse.move(end, y, { steps: 6 });
    await page.mouse.up();
  } else {
    const session = await page.context().newCDPSession(page);
    try {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: middle, y }],
      });
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: end, y }],
      });
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await session.detach();
    }
  }
  assert.equal(await rail.inputValue(), '4');
  await press(page.locator('[data-left]'));
  assert.equal(await rail.inputValue(), '3.5');
  await press(page.locator('[data-right]'));
}

async function slidePainting(page, input) {
  const stage = page.locator('[data-nyla-stage]');
  const rail = page.locator('.nyla input');
  await stage.scrollIntoViewIfNeeded();
  const point = (x, y) =>
    stage.evaluate(
      (svg, [lx, ly]) => {
        const position = new window.DOMPoint(lx, ly).matrixTransform(
          svg.getScreenCTM(),
        );
        return { x: position.x, y: position.y };
      },
      [x, y],
    );
  const grip = await point(179, 272);
  const midway = await point(211, 272);
  const end = await point(251, 272);
  const frame = page.locator('[data-nyla-window] [data-offset]');
  const held = async (value) => {
    await page.waitForFunction(
      (expected) =>
        Number(
          document.querySelector('[data-nyla-window] [data-offset]').dataset
            .offset,
        ) === expected,
      value,
    );
    assert.equal(await rail.inputValue(), String(value));
  };
  if (input === 'touch') {
    const client = await page.context().newCDPSession(page);
    const touch = (type, where) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: where ? [where] : [],
      });
    try {
      await touch('touchStart', grip);
      await touch('touchMove', midway);
      await held(1);
      await touch('touchCancel');
      await held(0);
      await touch('touchStart', grip);
      await touch('touchMove', end);
      await held(2.25);
      await touch('touchEnd');
      const start = await point(285, 170);
      await touch('touchStart', start);
      await touch('touchMove', await point(245, 170));
      await touch('touchEnd');
    } finally {
      await client.detach();
    }
  } else {
    await page.mouse.move(grip.x, grip.y);
    await page.mouse.down();
    await page.mouse.move(midway.x, midway.y);
    await held(1);
    await page.mouse.move(end.x, end.y);
    await held(2.25);
    await page.mouse.up();
    const start = await point(285, 170);
    const finish = await point(245, 170);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(finish.x, finish.y, { steps: 3 });
    await page.mouse.up();
  }
  assert.equal(await frame.getAttribute('data-offset'), '1');
  assert.equal(
    await page.locator('[data-nyla-handle]').getAttribute('transform'),
    'translate(206 275)',
  );
}

async function turnFinishedPainting(page, input, press) {
  const prints = page.locator('[data-nyla-turn-print]');
  const offsets = () =>
    prints
      .locator('svg[data-offset]')
      .evaluateAll((nodes) => nodes.map((n) => Number(n.dataset.offset)));
  const before = await offsets();
  const rabbit = prints.first();
  await rabbit.scrollIntoViewIfNeeded();
  if (input === 'touch') {
    const box = await rabbit.boundingBox();
    const client = await page.context().newCDPSession(page);
    try {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
      });
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchCancel',
        touchPoints: [],
      });
      assert.deepEqual(await offsets(), before);
    } finally {
      await client.detach();
    }
  }
  await press(rabbit);
  assert.deepEqual(await offsets(), [(before[0] + 1) % 4, before[1]]);
  const proofs = await page.locator('[data-kept]').evaluateAll((cards) =>
    cards.map((card) => ({
      expected: card.dataset.kept,
      actual: Array.from(
        card.querySelectorAll('[data-nyla-proof] > [data-nyla-pose]'),
        (pose) => pose.dataset.nylaPose,
      ).join(','),
    })),
  );
  for (const { expected, actual } of proofs) assert.equal(actual, expected);
}
test('the two striped prints are pinned offline from the title and saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-parade-'));
  const saved = join(dir, 'three-beacon-flight.html');
  const screenshots = process.env.INFINITY_GALAXY_PARADE_SCREENSHOTS;
  if (screenshots) await mkdir(screenshots, { recursive: true });
  t.after(async () => {
    await rm(saved, { force: true });
    await rmdir(dir);
  });
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
  });
  t.after(() => browser.close());
  const errors = [];
  const external = [];
  const headings = new Set();
  async function open(url, input) {
    const context = await browser.newContext({
      offline: true,
      hasTouch: input === 'touch',
      reducedMotion: input === 'keyboard' ? 'reduce' : 'no-preference',
      viewport: {
        width: input === 'keyboard' ? 320 : input === 'touch' ? 360 : 1100,
        height: 740,
      },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('request', (req) => {
      if (/^(https?|wss?):/i.test(req.url())) external.push(req.url());
    });
    await page.goto(url.href);
    return page;
  }
  const setup = await open(game, 'mouse');
  await setup.locator('[data-flight-open]').setInputFiles({
    name: 'synthetic-map.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(threeBeaconMap),
  });
  await assertThreeBeacons(setup);
  const download = setup.waitForEvent('download');
  await setup.locator('[data-flight-save]').click();
  await (await download).saveAs(saved);
  await setup.context().close();
  const original = await readFile(saved);
  for (const [locale, input] of [
    ['el-GR', 'touch'],
    ['de-DE', 'keyboard'],
    ['en-GB', 'mouse'],
  ]) {
    const press =
      input === 'touch'
        ? (el) => el.tap()
        : input === 'keyboard'
          ? keyboardPress
          : (el) => el.click();
    for (const [route, url] of [
      ['harbour', game],
      ['saved map', pathToFileURL(saved)],
    ]) {
      await t.test(`${route} · ${locale} · ${input}`, async () => {
        let page = await open(url, input);
        async function enter() {
          if (route === 'saved map') await assertThreeBeacons(page);
          await page.locator('.portable-language select').selectOption(locale);
          await enterParade(page, press);
          assert.equal(
            await page.locator('[data-striped-parade]').getAttribute('lang'),
            locale,
          );
          headings.add(
            await page
              .locator('[data-striped-parade]')
              .getByRole('heading', { level: 2 })
              .innerText(),
          );
        }
        try {
          await enter();
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-striped-parade]')
              .screenshot({ path: join(screenshots, 'first.png') });
          }
          if (input !== 'keyboard') {
            await slidePainting(page, input);
            await slideScreen(page, input, press);
          }
          await firstPin(page, press);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-striped-parade]')
              .screenshot({ path: join(screenshots, 'middle.png') });
          }
          await leaveParade(page, press);
          await enter();
          await firstPin(page, press);
          await page.context().close();
          page = await open(url, input);
          await enter();
          await firstPin(page, press);

          await finishParade(page, press, route === 'saved map');
          await turnFinishedPainting(page, input, press);
          if (screenshots) {
            await page.locator('[data-striped-parade]').screenshot({
              path: join(
                screenshots,
                `${locale}-${route.replace(' ', '-')}-ending.png`,
              ),
              animations: 'disabled',
            });
          }
          await replayParade(page, press);
          await leaveParade(page, press);
          if (route === 'saved map') await assertThreeBeacons(page);
          assert.equal(
            await page.locator('[data-flight-code]').textContent(),
            route === 'saved map' ? threeBeaconMap : 'IG1-H-0-D',
          );
          assert.ok(original.equals(await readFile(saved)));
        } finally {
          await page.context().close();
        }
      });
    }
  }
  assert.equal(headings.size, 3);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
});
