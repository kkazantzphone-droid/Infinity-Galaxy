import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-story="moonlight-mail"]';
const action = (name) => '[data-mail-action="' + name + '"]';
const field = '[data-mail-scene]';
const phases = (p, phase) =>
  p.locator(root + '[data-mail-phase="' + phase + '"]');
const orders = new WeakMap();
async function assertFocus(p, selector) {
  assert.ok(
    await p.locator(selector).evaluate((el) => el === document.activeElement),
  );
}
export const moonStart = [168, 200];
export const mailboxes = { star: [300, 68], flower: [300, 332] };
export async function dragMail(p, velocity, { held, cancel = false } = {}) {
  const scene = p.locator(field);
  await scene.scrollIntoViewIfNeeded();
  const points = await scene.evaluate((svg, [vx, vy]) => {
    const handle = svg.querySelector('[data-mail-handle]'),
      ax = handle.cx.baseVal.value,
      ay = handle.cy.baseVal.value;
    return Array.from({ length: 9 }, (_, i) => {
      const progress = i / 8,
        x = ax + (168 + vx * 18 - ax) * progress,
        y = ay + (200 + vy * 18 - ay) * progress;
      const pt = new window.DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
      return { x: pt.x, y: pt.y };
    });
  }, velocity);
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0);
  const session = touch ? await p.context().newCDPSession(p) : null;
  const send = (type, xy) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: xy ? [xy] : [],
    });
  try {
    if (touch) await send('touchStart', points[0]);
    else {
      await p.mouse.move(points[0].x, points[0].y);
      await p.mouse.down();
    }
    for (const pt of points.slice(1)) {
      if (touch) await send('touchMove', pt);
      else await p.mouse.move(pt.x, pt.y);
    }
    if (held) {
      await p.evaluate(
        () =>
          new Promise((r) =>
            window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
          ),
      );
      await held();
    }
    if (touch) await send(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (session) await session.detach();
  }
}
export async function waitForMail(p, press) {
  const phase = () => p.locator(root).getAttribute('data-mail-phase');
  const manual = await p.evaluate(
    () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
  );
  if (manual) {
    await p
      .locator(
        root + ':is([data-mail-phase="flying"], [data-mail-phase="landed"])',
      )
      .waitFor();
    for (let i = 0; i < 17 && (await phase()) === 'flying'; i++)
      await press(p.locator(action('step')));
  }
  await phases(p, 'landed').waitFor({ timeout: 15000 });
  return p.locator('[data-mail-receipt]').getAttribute('data-value');
}
async function deliver(p, press, box) {
  if (press === keyboardPress) {
    await assertFocus(p, field);
    await p.keyboard.press(box === 'star' ? 'ArrowUp' : 'ArrowDown');
    await p.keyboard.press('ArrowRight');
    await p.keyboard.press('Enter');
  } else await dragMail(p, [0, box === 'star' ? -4.1 : 4.1]);
  assert.equal(await waitForMail(p, press), box);
  const parcel = p.locator('[data-mail-parcel]');
  const end = await parcel.evaluate((g) => [+g.dataset.x, +g.dataset.y]);
  const center = mailboxes[box];
  assert.ok(Math.hypot(end[0] - center[0], end[1] - center[1]) <= 19.05);
}
export const moonmail = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await phases(p, 'aim').waitFor();
    const code = p.locator('[data-flight-code]');
    const map =
      (await code.count()) &&
      (await code.first().textContent()) !== 'IG1-H-0-D';
    orders.set(p, map ? ['flower', 'star'] : ['star', 'flower']);
  },
  async wrong(p, press) {
    await press(p.locator(action('send')));
    assert.equal(await waitForMail(p, press), 'moon');
    await assertFocus(p, action('again'));
    await press(p.locator(action('again')));
    await phases(p, 'aim').waitFor();
    await assertFocus(p, field);
    if (
      press !== keyboardPress &&
      (await p.evaluate(() => navigator.maxTouchPoints > 0))
    ) {
      const handle = p.locator('[data-mail-handle]'),
        before = await handle.evaluate((el) => [
          el.cx.baseVal.value,
          el.cy.baseVal.value,
        ]);
      await dragMail(p, [2.1, 2.2], { cancel: true });
      assert.deepEqual(
        await handle.evaluate((el) => [
          el.cx.baseVal.value,
          el.cy.baseVal.value,
        ]),
        before,
      );
      assert.equal(
        await p.locator(root).getAttribute('data-mail-phase'),
        'aim',
      );
    }
  },
  async first(p, press) {
    await deliver(p, press, orders.get(p)[0]);
    await assertFocus(p, action('next'));
    await press(p.locator(action('next')));
    await phases(p, 'aim').waitFor();
    await assertFocus(p, field);
  },
  async finish(p, press) {
    await deliver(p, press, orders.get(p)[1]);
    await assertFocus(p, action('chart'));
    await press(p.locator(action('chart')));
    await phases(p, 'chart').waitFor();
    await assertFocus(p, action('watch-star'));
    for (const name of orders.get(p)) {
      const path = await p
        .locator('[data-mail-track="' + name + '"]')
        .evaluate((el) => Array.from(el.points, (v) => [v.x, v.y]));
      assert.deepEqual(path[0], moonStart);
      assert.ok(path.length > 20);
      const dst = mailboxes[name],
        last = path.at(-1);
      assert.ok(Math.hypot(last[0] - dst[0], last[1] - dst[1]) <= 19.2);
      await press(p.locator(action('watch-' + name)));
      assert.ok(await p.locator('[data-mail-replay-parcel]').isVisible());
    }
  },
};
