import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-rainbow-wings]';
const scene = '[data-wings-scene]';
const action = (name) => '[data-wings-action="' + name + '"]';
const route = new WeakMap();

async function phase(page) {
  return page.locator(root).getAttribute('data-wings-phase');
}

async function use(page, press, name) {
  await press(page.locator(action(name)));
}

async function choose(page, press, sheet) {
  if ((await page.locator(root).getAttribute('data-wings-sheet')) !== sheet)
    await use(page, press, sheet);
}

async function onScreen(page, points) {
  const field = page.locator(scene);
  await field.scrollIntoViewIfNeeded();
  return field.evaluate(
    (svg, coordinates) =>
      coordinates.map(([x, y]) => {
        const p = new window.DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
        return { x: p.x, y: p.y, radiusX: 2, radiusY: 2 };
      }),
    points,
  );
}

export async function markPaper(page, x, height) {
  const [ink] = await onScreen(page, [[232 + x, 277 - height]]);
  if (await page.evaluate(() => navigator.maxTouchPoints > 0))
    await page.touchscreen.tap(ink.x, ink.y);
  else await page.mouse.click(ink.x, ink.y);
}

async function moveClip(page, dx, dy, cancel) {
  const field = page.locator(scene);
  await field.scrollIntoViewIfNeeded();
  const start = await page.locator('[data-wings-grip]').evaluate((g) => {
    const r = g.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  const scale = await field.evaluate((svg) => svg.getScreenCTM().d);
  const points = Array.from({ length: 10 }, (_, i) => ({
    x: start.x + (dx * scale * i) / 9,
    y: start.y + (dy * scale * i) / 9,
    radiusX: 2,
    radiusY: 2,
  }));
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
    const session = await page.context().newCDPSession(page);
    try {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [points[0]],
      });
      for (const point of points.slice(1))
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [point],
        });
      await session.send('Input.dispatchTouchEvent', {
        type: cancel ? 'touchCancel' : 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await session.detach();
    }
  } else {
    assert.ok(!cancel);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    for (const point of points.slice(1))
      await page.mouse.move(point.x, point.y);
    await page.mouse.up();
  }
}

export async function lowerPaper(page, travel, { cancel = false } = {}) {
  await moveClip(page, 0, travel, cancel);
}

async function wetPrint(scope) {
  return scope.evaluate((art) => ({
    height: Number(art.querySelector('[data-wings-front]').dataset.height),
    bands: [...art.querySelectorAll('[data-wings-band]')].map((band) => ({
      i: Number(band.dataset.index),
      pigment: band.dataset.pigment,
      x: Number(band.dataset.x),
      y: Number(band.dataset.y),
      ratio: Number(band.dataset.ratio),
    })),
  }));
}

async function printedBands(art) {
  return art.locator('[data-wing-band]').evaluateAll((nodes) =>
    nodes.map((n) => ({
      i: Number(n.dataset.index),
      pigment: n.dataset.wingBand,
      x: Number(n.dataset.sourceX),
      y: Number(n.dataset.sourceY),
    })),
  );
}

async function completeSheet(page, press, sheet, observe) {
  const visit = route.get(page);
  await choose(page, press, sheet);
  const firstInk = (sheet === 'round') === visit.saved ? 'leaf' : 'berry';
  const firstY = sheet === 'round' ? 28 : 33;
  for (const [i, ink] of [
    firstInk,
    firstInk === 'leaf' ? 'berry' : 'leaf',
  ].entries()) {
    if (press === keyboardPress) {
      await use(page, press, ink);
      await use(page, press, 'dot');
    } else {
      await press(page.locator('[data-wings-pen="' + ink + '"] image'));
      await markPaper(
        page,
        (visit.saved ? -1 : 1) * (i ? 23 : -17),
        firstY + 9 * i,
      );
    }
  }
  await observe?.('ink-marks-' + sheet);
  if (press === keyboardPress) await use(page, press, 'dip');
  else await moveClip(page, 208, -30, false);
  assert.equal(await phase(page), 'dip');
  if (press === keyboardPress) await use(page, press, 'soak');
  else await lowerPaper(page, visit.saved ? 14 : 9);
  assert.equal(await phase(page), 'wick');
  if (press === keyboardPress) await use(page, press, 'lift');
  else await lowerPaper(page, -26);
  assert.equal(await phase(page), 'paused');
  await observe?.('early-lift-' + sheet);
  if (press === keyboardPress) await use(page, press, 'resume');
  else await lowerPaper(page, 18);
  assert.equal(await phase(page), 'wick');
  const front = page.locator('[data-wings-front]');
  const before = Number(await front.getAttribute('data-height'));
  for (let i = 0; i < (sheet === 'round' ? 5 : 6); i++)
    await use(page, press, 'step');
  await observe?.('four-wet-colours-' + sheet);
  const { height, bands } = await wetPrint(page.locator(scene));
  assert.ok(height > before + 25);
  assert.equal(new Set(bands.map((b) => b.pigment)).size, 4);
  for (const i of [0, 1]) {
    const pair = bands.filter((b) => b.i === i);
    assert.equal(pair.length, 2);
    assert.equal(pair[0].x, pair[1].x);
    assert.ok(Math.abs(pair[0].y - pair[1].y) > 9);
  }
  await use(page, press, 'lift');
  assert.equal(await phase(page), 'kept');
  const finished = page.locator('[data-wings-keepsake="' + sheet + '"]');
  const finalHeight = Number(await finished.getAttribute('data-front'));
  const printed = await printedBands(
    finished.locator('[data-wing-print="right"]'),
  );
  assert.ok(finalHeight >= height);
  for (const wet of bands) {
    const band = printed.find(
      (b) => b.i === wet.i && b.pigment === wet.pigment,
    );
    assert.ok(band);
    assert.equal(band.x, wet.x);
    assert.ok(
      Math.abs(band.y - wet.y - (finalHeight - height) * wet.ratio) < 0.01,
    );
  }
  visit.prints[sheet] = { bands: printed, height: finalHeight };
}

export const wings = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page.locator(root).waitFor();
    assert.equal(await phase(page), 'mark');
    const code = page.locator('[data-flight-code]').first();
    const saved =
      (await code.count()) > 0 && (await code.textContent()) !== 'IG1-H-0-D';
    route.set(page, {
      saved,
      order: saved ? ['tail', 'round'] : ['round', 'tail'],
      prints: {},
    });
  },
  async wrong(page, press, observe) {
    await choose(page, press, route.get(page).order[0]);
    await use(page, press, 'dot');
    await use(page, press, 'dip');
    for (let i = 0; i < 4; i++) await use(page, press, 'deeper');
    await use(page, press, 'soak');
    assert.equal(await phase(page), 'washed');
    await observe?.('submerged-dot-washed');
    await use(page, press, 'again');
    assert.equal(await phase(page), 'mark');
  },
  async first(page, press, observe) {
    await completeSheet(page, press, route.get(page).order[0], observe);
    await use(page, press, 'next');
    assert.equal(await phase(page), 'mark');
  },
  async finish(page, press, observe) {
    const visit = route.get(page);
    await completeSheet(page, press, visit.order[1], observe);
    await use(page, press, 'show');
    assert.equal(await phase(page), 'garden');
    for (const sheet of visit.order) {
      const kept = page.locator('[data-wings-keepsake="' + sheet + '"]');
      assert.ok(
        Math.abs(
          Number(await kept.getAttribute('data-front')) -
            visit.prints[sheet].height,
        ) < 1,
      );
      const actual = await printedBands(kept);
      assert.equal(actual.length, 2 * visit.prints[sheet].bands.length);
      for (const original of visit.prints[sheet].bands)
        assert.equal(
          actual.filter(
            (band) =>
              band.i === original.i &&
              band.pigment === original.pigment &&
              Math.abs(band.x - original.x) < 0.1 &&
              Math.abs(band.y - original.y) < 0.75,
          ).length,
          2,
        );
      await use(page, press, 'watch-' + sheet);
    }
    return { order: visit.order, prints: visit.prints };
  },
};
