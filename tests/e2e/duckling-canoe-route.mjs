import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-duckling-canoe]',
  scene = '[data-canoe-scene]',
  action = (id) => 'button[data-canoe-action="' + id + '"]';
const nearly = (a, b, tolerance = 0.12) =>
  assert.ok(Math.abs(a - b) <= tolerance, 'expected ' + a + ' near ' + b);
const settled = (page) =>
  page.locator(root + '[data-canoe-moving="false"]').waitFor();
async function stroke(page, press, paddle, count = 1) {
  for (let n = 0; n < count; n++) {
    await press(page.locator(action(paddle)));
    await settled(page);
  }
}
async function position(page, selector) {
  return page.locator(selector).evaluate((el) => {
    const stage = el.closest('svg[data-canoe-scene]'),
      m = stage.getScreenCTM().inverse().multiply(el.getScreenCTM());
    return { x: m.e, y: m.f, angle: (Math.atan2(m.b, m.a) * 180) / Math.PI };
  });
}
async function dragPaddle(page, paddle) {
  const svg = page.locator(scene);
  await svg.scrollIntoViewIfNeeded();
  const g = '[data-canoe-grip="' + paddle + '"]',
    boat = await position(page, '[data-canoe-boat]'),
    tip = await position(page, g),
    rad = (boat.angle * Math.PI) / 180;
  const points = await svg.evaluate(
    (el, { tip, rad }) =>
      [0, 12, 24, 36, 48].map((d) => {
        const v = new window.DOMPoint(
          tip.x - d * Math.sin(rad),
          tip.y + d * Math.cos(rad),
        ).matrixTransform(el.getScreenCTM());
        return { x: v.x, y: v.y };
      }),
    { tip, rad },
  );
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0),
    session = touch ? await page.context().newCDPSession(page) : null;
  const dispatch = (type, p) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: p ? [{ ...p, radiusX: 2, radiusY: 2 }] : [],
    });
  try {
    if (touch) await dispatch('touchStart', points[0]);
    else {
      await page.mouse.move(points[0].x, points[0].y);
      await page.mouse.down();
    }
    for (const [i, p] of points.slice(1).entries()) {
      if (touch) await dispatch('touchMove', p);
      else await page.mouse.move(p.x, p.y);
      if (i === 1) {
        await svg.evaluate(
          () =>
            new Promise((r) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(r),
              ),
            ),
        );
        const halfway = await position(page, '[data-canoe-boat]'),
          blade = await position(page, g);
        nearly(Math.abs(halfway.angle - boat.angle), 22.5, 1.3);
        nearly(blade.x, tip.x - 24 * Math.sin(rad), 1.2);
        nearly(blade.y, tip.y + 24 * Math.cos(rad), 1.2);
      }
    }
    if (touch) await dispatch('touchEnd', null);
    else await page.mouse.up();
  } finally {
    await session?.detach();
  }
}
async function twoPaddles(page, unequal) {
  const stage = page.locator(scene);
  await stage.scrollIntoViewIfNeeded();
  const grips = await Promise.all(
    ['left', 'right'].map((s) =>
      position(page, '[data-canoe-grip="' + s + '"]'),
    ),
  );
  const screen = await stage.evaluate(
    (el, { grips, unequal }) =>
      [0, 0.5, 1].map((f) =>
        grips.map((p, i) => {
          const q = new window.DOMPoint(
            p.x,
            p.y + 48 * f * (unequal && i === 1 ? 0.5 : 1),
          ).matrixTransform(el.getScreenCTM());
          return { x: q.x, y: q.y, id: i + 1, radiusX: 2, radiusY: 2 };
        }),
      ),
    { grips, unequal },
  );
  const session = await page.context().newCDPSession(page);
  try {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: screen[0],
    });
    for (const fingers of screen.slice(1))
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: fingers,
      });
    await stage.evaluate(
      () =>
        new Promise((r) =>
          window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
        ),
    );
    const b = await position(page, '[data-canoe-boat]');
    nearly(b.angle, unequal ? 22.5 : 0, 0.8);
    if (!unequal) nearly(b.y, 271, 0.5);
    await session.send('Input.dispatchTouchEvent', {
      type: unequal ? 'touchCancel' : 'touchEnd',
      touchPoints: [],
    });
    if (unequal) nearly((await position(page, '[data-canoe-boat]')).y, 319);
  } finally {
    await session.detach();
  }
}
export const canoe = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page
      .locator(root + '[data-canoe-arrivals=""][data-canoe-phase="pond"]')
      .waitFor();
    assert.equal(await page.locator('[data-canoe-cue="pull"]').count(), 1);
    for (const label of await page.locator('.canoe-deck button span').all()) {
      assert.ok(
        await label.evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return (
            range.getClientRects().length <=
            el.textContent.trim().split(/\s+/).length
          );
        }),
        'each paddle button keeps its words intact',
      );
    }
    const b = await position(page, '[data-canoe-boat]');
    nearly(b.x, 300);
    nearly(b.y, 319);
  },
  async wrong(page, press) {
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
      await twoPaddles(page, true);
      await twoPaddles(page, false);
      await stroke(page, press, 'both');
    } else await stroke(page, press, 'both', 2);
    assert.equal(
      await page.locator(root).getAttribute('data-canoe-result'),
      'bank',
    );
    const stopped = await position(page, '[data-canoe-boat]');
    const contact = await position(page, '[data-canoe-bank]');
    nearly(contact.x, stopped.x);
    assert.ok(stopped.y - contact.y >= 34 && stopped.y - contact.y <= 37.1);
    await stroke(page, press, 'back');
    const back = await position(page, '[data-canoe-boat]');
    nearly(back.y - stopped.y, 48);
    assert.equal(
      await page.locator(root).getAttribute('data-canoe-arrivals'),
      '',
    );
  },
  async first(page, press) {
    const willow =
        press === keyboardPress ||
        (await page.evaluate(() => navigator.maxTouchPoints > 0)),
      paddle = willow ? 'right' : 'left';
    if (press === keyboardPress) await stroke(page, press, paddle);
    else await dragPaddle(page, paddle);
    const b = await position(page, '[data-canoe-boat]');
    nearly(b.angle, willow ? -45 : 45, 1.3);
    await stroke(page, press, 'both', 4);
    assert.equal(
      await page.locator(root).getAttribute('data-canoe-arrivals'),
      willow ? 'willow' : 'lily',
    );
  },
  async finish(page, press) {
    const el = page.locator(root),
      first = await el.getAttribute('data-canoe-arrivals'),
      second = first === 'lily' ? 'willow' : 'lily';
    await stroke(page, press, first === 'lily' ? 'right' : 'left', 3);
    await stroke(page, press, 'both', first === 'lily' ? 5 : 6);
    assert.equal(
      await el.getAttribute('data-canoe-arrivals'),
      [first, second].join(','),
    );
    const wake = await page.locator('[data-canoe-wake]').getAttribute('points'),
      art = await page.locator('[data-canoe-art]').getAttribute('href');
    await press(page.locator(action('parade')));
    await page.locator(root + '[data-canoe-phase="parade"]').waitFor();
    if ((await el.getAttribute('data-canoe-moving')) === 'true')
      await settled(page);
    else
      for (
        let i = 0;
        i < 9 && (await page.locator(action('step')).isEnabled());
        i++
      )
        await press(page.locator(action('step')));
    assert.equal(
      await page.locator('[data-canoe-wake]').getAttribute('points'),
      wake,
    );
    assert.notEqual(
      await page.locator('[data-canoe-art]').getAttribute('href'),
      art,
    );
    assert.equal(
      await page.locator('[data-canoe-cove]').getAttribute('data-canoe-cove'),
      second,
    );
    const vertices = wake.split(' ').map((pair) => pair.split(',').map(Number));
    for (const [i, guest] of [first, second].entries()) {
      let remaining = 43 + i * 31,
        met = false;
      for (let j = vertices.length - 1; j > 0; j--) {
        const [x, y] = vertices[j],
          [u, v] = vertices[j - 1],
          len = Math.hypot(x - u, y - v);
        if (len < 0.001) continue;
        if (remaining <= len) {
          const d = await position(page, '[data-canoe-duck="' + guest + '"]');
          nearly(d.x, x + ((u - x) * remaining) / len);
          nearly(d.y, y + ((v - y) * remaining) / len);
          met = true;
          break;
        }
        remaining -= len;
      }
      assert.ok(met);
    }
    await press(page.locator(action('encore')));
    assert.ok(
      Number(await el.getAttribute('data-canoe-cursor')) < vertices.length - 1,
    );
  },
};
