import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdir, mkdtemp, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  enterPress,
  leavePress,
  firstTicket,
  finishPress,
  replayPress,
} from './ticket-press-route.mjs';
import { assertThreeBeacons, threeBeaconMap } from './gulls-side-trip.mjs';

const game = process.env.INFINITY_GALAXY_TICKETS_HTML
  ? pathToFileURL(resolve(process.env.INFINITY_GALAXY_TICKETS_HTML))
  : new URL(
      '../../.cache/galaxy-delivery/Infinity-Galaxy.html',
      import.meta.url,
    );

async function tabTo(control) {
  const page = control.page();
  const limit =
    (await page.locator('button,select,input,[tabindex]').count()) + 4;
  for (let i = 0; i < limit; i++) {
    if (await control.evaluate((el) => el === el.ownerDocument.activeElement)) {
      return;
    }
    await page.keyboard.press('Tab');
  }
  assert.fail('Tab could not reach ' + control);
}
async function keyboardPress(control) {
  await tabTo(control);
  await control.page().keyboard.press('Space');
}
async function picturedKeys(page) {
  const lever = page.locator('[data-gwen-lever]'),
    stamp = page.locator('[data-gwen-stamper]');
  assert.equal(
    await lever.getAttribute('aria-label'),
    await page.locator('.gwen input').getAttribute('aria-label'),
  );
  assert.equal(
    await stamp.getAttribute('aria-label'),
    await page.locator('[data-stamp]').getAttribute('aria-label'),
  );
  await tabTo(lever);
  await page.keyboard.press('PageUp');
  await page.keyboard.press('ArrowRight');
  assert.equal(await lever.getAttribute('aria-valuenow'), '5');
  await page.keyboard.press('Home');
  assert.equal(
    await page.locator('[data-gwen-wheel]').getAttribute('data-gwen-wheel'),
    '4',
  );
  await tabTo(stamp);
  await page.keyboard.press('Enter');
  assert.equal(
    await page
      .locator('[data-kept="1"] [data-gwen-face]')
      .getAttribute('data-gwen-face'),
    'front',
  );
}

async function sweepLever(page, input, press) {
  const rail = page.locator('.gwen input');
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
  assert.equal(await rail.inputValue(), '10');
  assert.equal(
    await page.locator('[data-ticket-press]').getAttribute('data-wheel'),
    '10',
  );
  await press(page.locator('[data-return]'));
  assert.equal(await rail.inputValue(), '0');
  assert.equal(
    await page.locator('[data-ticket-press]').getAttribute('data-wheel'),
    '8',
  );
}
// Measure the painted knob and axle in screen space, independent of slider travel.
async function mechanism(page) {
  return page.locator('[data-gwen-lever]').evaluate((lever) => {
    function centre(el) {
      const p = el.ownerSVGElement.createSVGPoint();
      p.x = el.cx.baseVal.value;
      p.y = el.cy.baseVal.value;
      const point = p.matrixTransform(el.getScreenCTM());
      return { x: point.x, y: point.y };
    }
    return {
      knob: centre(lever.querySelector('[data-gwen-handle] ellipse')),
      pivot: centre(lever.querySelector(':scope > circle')),
      value: Number(lever.getAttribute('aria-valuenow')),
    };
  });
}
function afterTurn(start, pivot, units) {
  const a = (units * 7.5 * Math.PI) / 180,
    x = start.x - pivot.x,
    y = start.y - pivot.y;
  return {
    x: pivot.x + x * Math.cos(a) - y * Math.sin(a),
    y: pivot.y + x * Math.sin(a) + y * Math.cos(a),
  };
}
async function paintedStroke(page, input, units, cancel = false) {
  const start = await mechanism(page),
    hand = { x: start.knob.x + 2, y: start.knob.y - 1 };
  const session =
    input === 'touch' ? await page.context().newCDPSession(page) : null;
  const touch = (type, p) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: p ? [p] : [],
    });
  try {
    if (session) await touch('touchStart', hand);
    else {
      await page.mouse.move(hand.x, hand.y);
      await page.mouse.down();
    }
    for (const n of [
      Math.sign(units) * Math.ceil(Math.abs(units) / 2),
      units,
    ]) {
      const p = afterTurn(hand, start.pivot, n);
      if (session) await touch('touchMove', p);
      else await page.mouse.move(p.x, p.y, { steps: 4 });
      await page.waitForFunction(
        (value) =>
          Number(
            document
              .querySelector('[data-gwen-lever]')
              .getAttribute('aria-valuenow'),
          ) === value,
        start.value + n,
      );
      const actual = await mechanism(page),
        want = afterTurn(start.knob, start.pivot, n);
      assert.ok(
        Math.hypot(actual.knob.x - want.x, actual.knob.y - want.y) < 1,
        `Held ${start.value}→${start.value + n}: pivot ${JSON.stringify(start.pivot)}→${JSON.stringify(actual.pivot)}, expected knob ${JSON.stringify(want)}, got ${JSON.stringify(actual.knob)}`,
      );
    }
    if (session) await touch(cancel ? 'touchCancel' : 'touchEnd');
    else {
      if (cancel) {
        // A mouse can lose its captured pointer when another surface takes it.
        await page
          .locator('[data-gwen-lever]')
          .evaluate((el) => el.releasePointerCapture(1));
        const p = afterTurn(hand, start.pivot, units);
        await page.mouse.move(p.x + 1, p.y);
      }
      await page.mouse.up();
    }
  } finally {
    await session?.detach();
  }
  assert.equal(
    (await mechanism(page)).value,
    cancel ? start.value : start.value + units,
  );
}
async function printedPictures(page, input, press, alternate) {
  const root = page.locator('[data-ticket-press]'),
    stamp = page.locator('[data-gwen-stamper]');
  const wheel = () => root.getAttribute('data-wheel');
  const box = await page.locator('[data-gwen-stamp-hit]').boundingBox();
  assert.ok(
    box && box.width >= 44 && box.height >= 44,
    'brass press has a finger-sized filled target',
  );
  assert.ok(await stamp.getAttribute('aria-label'));
  await paintedStroke(page, input, 5, true);
  assert.equal(await wheel(), '0');
  const motifs = [];
  for (const [index, units] of [5, alternate ? 8 : 4].entries()) {
    await paintedStroke(page, input, units);
    const held = index === 0 ? 0 : 4;
    assert.equal(Number(await wheel()), held + units);
    await press(stamp);
    assert.equal(
      await root.getAttribute('data-stage'),
      String(index),
      'stamper waits for the lever to come home',
    );
    await paintedStroke(page, input, -units);
    const tooth = Math.floor((held + units) / 4);
    assert.equal(
      Number(await wheel()),
      tooth * 4,
      'holding pawl keeps each complete tooth',
    );
    const cell = page.locator(
      '[data-gwen-stock="' + tooth + '"] [data-gwen-motif]',
    );
    const gap = await cell.evaluate((m) => {
      const svg = m.ownerSVGElement,
        stock = m.closest('[data-gwen-stock]'),
        win = svg.querySelector('[data-gwen-window]');
      const origin = svg.createSVGPoint(),
        tileCentre = origin.matrixTransform(stock.getScreenCTM());
      origin.x = win.x.baseVal.value + win.width.baseVal.value / 2;
      origin.y = win.y.baseVal.value + win.height.baseVal.value / 2;
      const frameCentre = origin.matrixTransform(svg.getScreenCTM());
      return (
        Math.hypot(tileCentre.x - frameCentre.x, tileCentre.y - frameCentre.y) /
        svg.getScreenCTM().a
      );
    });
    assert.ok(gap < 1, 'printed sheet must be under the actual brass window');
    const face = await cell
      .locator('path')
      .evaluate((p) => [p.getAttribute('d'), p.getAttribute('fill')]);
    // Print by touching the real brass handle, including the former narrow dead area.
    const plate = await stamp.locator('path').boundingBox();
    assert.ok(plate);
    const centre = {
      x: plate.x + plate.width / 2,
      y: plate.y + plate.height / 2,
    };
    if (index === 0 && input === 'touch') {
      const session = await page.context().newCDPSession(page);
      try {
        const contact = (type, points) =>
          session.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: points,
          });
        await contact('touchStart', [centre]);
        await contact('touchCancel', []);
        await contact('touchStart', [centre]);
        await contact('touchMove', [
          { x: centre.x + box.width + 10, y: centre.y },
        ]);
        await contact('touchEnd', []);
        assert.equal(await root.getAttribute('data-stage'), '0');
      } finally {
        await session.detach();
      }
    }
    const x = centre.x + (index === 0 && alternate ? 20 : 0),
      y = centre.y - (index === 0 && !alternate ? 20 : 0);
    if (input === 'touch') await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    const ticket = page.locator('[data-kept="' + tooth + '"]');
    await ticket.waitFor();
    assert.equal(
      await ticket.locator('[data-gwen-face]').getAttribute('data-gwen-face'),
      'front',
    );
    assert.deepEqual(
      await ticket
        .locator('[data-gwen-motif] path')
        .evaluate((p) => [p.getAttribute('d'), p.getAttribute('fill')]),
      face,
    );
    motifs.push(face);
  }
  assert.notDeepEqual(motifs[0], motifs[1]);
  const tickets = page.locator('[data-kept]');
  for (let i = 0; i < 2; i++) {
    const ticket = tickets.nth(i);
    await press(ticket);
    assert.equal(
      await ticket.locator('[data-gwen-face]').getAttribute('data-gwen-face'),
      'back',
    );
    assert.deepEqual(
      await ticket
        .locator('[data-gwen-motif] path')
        .evaluate((p) => [p.getAttribute('d'), p.getAttribute('fill')]),
      motifs[i],
    );
  }
}
test('the two parade tickets are stamped offline from the title and saved map', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinity-parade-'));
  const saved = join(dir, 'three-beacon-flight.html');
  const screenshots = process.env.INFINITY_GALAXY_TICKETS_SCREENSHOTS;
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
          await enterPress(page, press);
          assert.equal(
            await page.locator('[data-ticket-press]').getAttribute('lang'),
            locale,
          );
          headings.add(
            await page
              .locator('[data-ticket-press]')
              .getByRole('heading', { level: 2 })
              .innerText(),
          );
        }
        try {
          await enter();
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-ticket-press]')
              .screenshot({ path: join(screenshots, 'first.png') });
          }
          if (input !== 'keyboard') {
            await sweepLever(page, input, press);
            await leavePress(page, press);
            await enter();
            await printedPictures(page, input, press, route === 'saved map');
            await leavePress(page, press);
            await enter();
          } else {
            await picturedKeys(page);
            await leavePress(page, press);
            await enter();
          }
          await firstTicket(page, press);
          if (screenshots && locale === 'el-GR' && route === 'harbour') {
            await page
              .locator('[data-ticket-press]')
              .screenshot({ path: join(screenshots, 'middle.png') });
          }
          await leavePress(page, press);
          await enter();
          await firstTicket(page, press);
          await page.context().close();
          page = await open(url, input);
          await enter();
          await firstTicket(page, press);

          await finishPress(page, press, route === 'saved map');
          if (screenshots) {
            await page.locator('[data-ticket-press]').screenshot({
              path: join(
                screenshots,
                `${locale}-${route.replace(' ', '-')}-ending.png`,
              ),
              animations: 'disabled',
            });
          }
          await replayPress(page, press);
          await leavePress(page, press);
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
