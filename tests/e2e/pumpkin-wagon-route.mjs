import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-pumpkin-wagon]',
  scene = '[data-wagon-scene]',
  sel = (kind, id) => '[data-wagon-' + kind + '="' + id + '"]',
  action = (id) => sel('action', id);
const attr = (p, n) => p.locator(root).getAttribute('data-wagon-' + n),
  near = (a, b, t = 0.06) =>
    assert.ok(Math.abs(a - b) < t, 'expected ' + a + ' near ' + b);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
async function position(page, q) {
  return page.locator(q).evaluate((el) => {
    const m = el
      .closest('[data-wagon-scene]')
      .getScreenCTM()
      .inverse()
      .multiply(el.getScreenCTM());
    return { x: m.e, y: m.f };
  });
}
async function tracks(p) {
  return Promise.all(
    [-1, 1].map((s) => p.locator(sel('track', s)).getAttribute('points')),
  );
}
async function rigid(p) {
  const [n, h, a, l, r] = await Promise.all(
    [
      '[data-wagon-nose]',
      '[data-wagon-hitch]',
      '[data-wagon-axle]',
      sel('wheel', -1),
      sel('wheel', 1),
    ].map((q) => position(p, q)),
  );
  near(distance(n, h), 36);
  near(distance(h, a), 48);
  near(distance(l, r), 38);
}
async function leadDrag(p, to, checking = false, cancel = false) {
  const svg = p.locator(scene);
  await svg.scrollIntoViewIfNeeded();
  const from = await position(p, '[data-wagon-nose]'),
    steps = Math.max(2, Math.ceil(distance(from, to) / 22));
  const data = await svg.evaluate(
    (el, { from, to, steps }) =>
      Array.from({ length: steps + 1 }, (_, i) => {
        const a = new window.DOMPoint(
          from.x + ((to.x - from.x) * i) / steps,
          from.y + ((to.y - from.y) * i) / steps,
        ).matrixTransform(el.getScreenCTM());
        return { x: a.x, y: a.y };
      }),
    { from, to, steps },
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    client = touch ? await p.context().newCDPSession(p) : null,
    send = (type, q) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: q ? [{ ...q, radiusX: 2, radiusY: 2 }] : [],
      });
  try {
    if (client) await send('touchStart', data[0]);
    else {
      await p.mouse.move(data[0].x, data[0].y);
      await p.mouse.down();
    }
    for (const [i, t] of data.slice(1).entries()) {
      if (client) await send('touchMove', t);
      else await p.mouse.move(t.x, t.y);
      if (i === 0 && checking) {
        await svg.evaluate(
          () =>
            new Promise((r) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(r),
              ),
            ),
        );
        const cur = await position(p, '[data-wagon-nose]');
        near(cur.x, from.x + (to.x - from.x) / steps, 1.3);
        near(cur.y, from.y + (to.y - from.y) / steps, 1.3);
        await rigid(p);
      }
    }
    if (client) await send(cancel ? 'touchCancel' : 'touchEnd', null);
    else await p.mouse.up();
  } finally {
    await client?.detach();
  }
}
async function focusScene(p) {
  const el = p.locator(scene),
    limit = (await p.locator('button,select,[tabindex]').count()) + 3;
  for (
    let i = 0;
    i < limit && !(await el.evaluate((e) => document.activeElement === e));
    i++
  )
    await p.keyboard.press('Tab');
  assert.ok(await el.evaluate((e) => document.activeElement === e));
}
async function move(p, press, x, y, checking = false) {
  const start = await position(p, '[data-wagon-nose]'),
    to = { x: x ?? start.x, y: y ?? start.y };
  if (press !== keyboardPress) {
    await leadDrag(p, to, checking);
    return;
  }
  await focusScene(p);
  for (const axis of ['x', 'y']) {
    const d = to[axis] - start[axis],
      key =
        axis === 'x'
          ? d > 0
            ? 'ArrowRight'
            : 'ArrowLeft'
          : d > 0
            ? 'ArrowDown'
            : 'ArrowUp';
    for (let i = 0; i < Math.round(Math.abs(d) / 24); i++)
      await p.keyboard.press(key);
  }
}
const pressAction = (p, press, id) => press(p.locator(action(id)));
async function readLoads(p) {
  return p
    .locator('[data-wagon-load-bay] [data-wagon-crate]')
    .evaluateAll((el) => el.map((e) => e.dataset.wagonCrate));
}
async function pickUp(p, press, fruit) {
  const zone = p.locator(sel('pick-zone', fruit));
  const box = await zone.boundingBox();
  assert.ok(box && box.width >= 44 && box.height >= 44);
  if (!(await p.evaluate(() => navigator.maxTouchPoints > 0))) {
    await pressAction(p, press, 'load');
    return;
  }
  const painted = await p.locator(sel('patch', fruit) + ' image').boundingBox();
  assert.ok(painted);
  const offset = fruit === 'apple' ? 20 : -20;
  assert.ok(Math.abs(offset) > painted.width / 2);
  await p.touchscreen.tap(
    box.x + box.width / 2 + offset,
    box.y + box.height / 2,
  );
}
export const wagon = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-wagon-phase="orchard"]').waitFor();
    assert.equal(await attr(p, 'loads'), '');
    assert.equal(await p.locator('[data-wagon-pick-zone]').count(), 0);
    assert.equal(await p.locator('[data-wagon-cue="lead"]').count(), 1);
    await rigid(p);
  },
  async wrong(p, press) {
    await pressAction(p, press, 'load');
    assert.equal(await attr(p, 'result'), 'far');
    if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
      const before = await tracks(p);
      await leadDrag(p, { x: 308, y: 242 }, true, true);
      assert.deepEqual(await tracks(p), before);
      near((await position(p, '[data-wagon-nose]')).y, 270);
    }
    await move(p, press, 308, 126, true);
    await move(p, press, 200, null);
    assert.equal(await attr(p, 'caught'), 'wheel');
    assert.equal(
      await p.locator('[data-wagon-contact]').getAttribute('data-wagon-side'),
      '-1',
    );
    await rigid(p);
    const before = await position(p, '[data-wagon-nose]'),
      oldRuts = await tracks(p);
    assert.ok(before.x < 245);
    await pressAction(p, press, 'back');
    assert.equal(await attr(p, 'result'), 'clear');
    const after = await position(p, '[data-wagon-nose]');
    near(after.x - before.x, 38, 1.5);
    near(after.y, before.y, 0.2);
    (await tracks(p)).forEach((t, i) => assert.ok(t.startsWith(oldRuts[i])));
  },
  async first(p, press) {
    const alt =
        press === keyboardPress ||
        (await p.evaluate(() => navigator.maxTouchPoints > 0)),
      first = alt ? 'pumpkin' : 'apple',
      x = alt ? 548 : 68;
    await move(p, press, null, 54);
    await move(p, press, x, null);
    assert.equal(await attr(p, 'caught'), '');
    assert.equal(await attr(p, 'loadable'), first);
    await pickUp(p, press, first);
    assert.deepEqual(await readLoads(p), [first]);
    assert.equal(await attr(p, 'loads'), first);
  },
  async finish(p, press) {
    const first = await attr(p, 'loads'),
      second = first === 'apple' ? 'pumpkin' : 'apple',
      x = first === 'apple' ? 548 : 68;
    await move(p, press, null, 149);
    await move(p, press, null, press === keyboardPress ? 84 : 65);
    await move(p, press, x, null, true);
    await rigid(p);
    assert.equal(await attr(p, 'loadable'), second);
    await pickUp(p, press, second);
    assert.deepEqual(await readLoads(p), [first, second]);
    const original = await tracks(p),
      last = await position(p, '[data-wagon-nose]'),
      art = await p.locator('[data-wagon-art]').getAttribute('href');
    await pressAction(p, press, 'picnic');
    assert.equal(await attr(p, 'phase'), 'picnic');
    assert.notEqual(
      await p.locator('[data-wagon-art]').getAttribute('href'),
      art,
    );
    assert.deepEqual(await tracks(p), original);
    const payloads = [];
    assert.equal(
      await p.locator('[data-wagon-detail] use').getAttribute('href'),
      '#pippa-actual-rig',
    );
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      await pressAction(p, press, 'step');
      near(Number(await attr(p, 'progress')), t);
      const idx = Number(await attr(p, 'frame'));
      for (const [i, side] of [-1, 1].entries()) {
        const [x, y] = original[i].split(' ')[idx].split(',').map(Number),
          point = await position(p, sel('wheel', side));
        near(point.x, x);
        near(point.y, y);
      }
      payloads.push(await readLoads(p));
    }
    assert.deepEqual(payloads[0], []);
    assert.ok(payloads.some((a) => a.length === 1 && a[0] === first));
    assert.deepEqual(payloads[4], [first, second]);
    const restored = await position(p, '[data-wagon-nose]');
    near(restored.x, last.x);
    near(restored.y, last.y);
    await pressAction(p, press, 'play');
    if ((await attr(p, 'motion')) === 'true') {
      await p.waitForFunction(
        () =>
          Number(
            document.querySelector('[data-pumpkin-wagon]').dataset
              .wagonProgress,
          ) >= 1,
      );
    } else {
      assert.equal(await attr(p, 'progress'), '0');
      for (let i = 0; i < 4; i++) await pressAction(p, press, 'step');
    }
    assert.deepEqual(await readLoads(p), [first, second]);
  },
};
