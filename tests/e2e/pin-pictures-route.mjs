import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-pin-root]',
  stage = '[data-pin-field]',
  panel = (id) => '[data-pin-relief="' + id + '"]',
  button = (id) => '[data-pin-action="' + id + '"]';
const act = (p, f, id) => f(p.locator(button(id))),
  stamp = new WeakMap();
const near = (a, b, t = 0.12) => assert.ok(Math.abs(a - b) < t, a + ' vs ' + b);
const read = async (p, id = 'work') =>
  p.locator(panel(id)).evaluate((g) => ({
    x: +g.dataset.x,
    y: +g.dataset.y,
    angle: +g.dataset.angle,
    shape: g.dataset.shape,
    pins: Array.from(g.querySelectorAll('[data-pin-index]'), (n) => ({
      z: +n.dataset.height,
      fill: n.querySelector('ellipse').getAttribute('fill'),
    })),
  }));
const phase = (p) => p.locator(root).getAttribute('data-pin-phase');
async function stroke(p, grip, locations, { cancel = false, held } = {}) {
  const field = p.locator(stage);
  await field.scrollIntoViewIfNeeded();
  const pts = await p.locator(grip).evaluate(
    (g, points) =>
      points.map(([x, y]) => {
        const pt = new window.DOMPoint(x, y).matrixTransform(g.getScreenCTM());
        return { x: pt.x, y: pt.y };
      }),
    locations,
  );
  const cd = (await p.evaluate(() => navigator.maxTouchPoints > 0))
    ? await p.context().newCDPSession(p)
    : null;
  const touch = (type, at) =>
    cd.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
  try {
    const [start, ...rest] = pts;
    if (cd) await touch('touchStart', start);
    else {
      await p.mouse.move(start.x, start.y);
      await p.mouse.down();
    }
    for (const pt of rest) {
      if (cd) await touch('touchMove', pt);
      else await p.mouse.move(pt.x, pt.y, { steps: 4 });
    }
    await field.evaluate(
      () =>
        new Promise((r) =>
          window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
        ),
    );
    if (held) await held();
    if (cd) await touch(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (cd) await cd.detach();
  }
}
async function start(p) {
  await p.locator(root + '[data-pin-phase=place][data-shape=shell]').waitFor();
  const r = await read(p);
  assert.equal(r.pins.length, 405);
  assert.ok(r.pins.every((k) => k.z === 0));
}
async function wrong(p, f) {
  const blank = await read(p);
  if (
    f !== keyboardPress &&
    (await p.evaluate(() => navigator.maxTouchPoints > 0))
  ) {
    await stroke(
      p,
      '[data-pin-handle]',
      [
        [0, 0],
        [0, 96],
      ],
      {
        cancel: true,
        held: async () => assert.ok((await read(p)).pins.some((n) => n.z > 0)),
      },
    );
    assert.deepEqual(await read(p), blank);
  }
  await act(p, f, 'lift');
  await act(p, f, 'put');
  assert.equal(await phase(p), 'peek');
  assert.equal(await p.locator(root).getAttribute('data-note'), 'more');
  await act(p, f, 'lift');
  assert.deepEqual(await read(p), blank);
}
async function make(p, f, shape) {
  const before = await read(p),
    keyboard = f === keyboardPress,
    sign = shape === 'shell' ? 1 : -1;
  if (keyboard) {
    await act(p, f, sign === 1 ? 'right' : 'left');
    await act(p, f, 'rotate');
    for (let i = 0; i < 4; i++) await act(p, f, 'push');
  } else {
    const dx = sign * 18,
      dy = sign * 13;
    await stroke(
      p,
      '[data-pin-shape]',
      [
        [-12, 8],
        [-12 + dx, 8 + dy],
      ],
      {
        held: async () => {
          const r = await read(p);
          near(r.x, before.x + dx);
          near(r.y, before.y + dy);
        },
      },
    );
    const arm = (shape === 'shell' ? 150 : 107) / 2 + 13,
      theta = (sign * Math.PI) / 6;
    await stroke(
      p,
      '[data-pin-rotate]',
      [
        [0, 0],
        [arm * (Math.cos(theta) - 1), arm * Math.sin(theta)],
      ],
      { held: async () => near((await read(p)).angle, sign * 30) },
    );
    await stroke(
      p,
      '[data-pin-handle]',
      [
        [0, 0],
        [0, 96],
      ],
      {
        held: async () =>
          near(
            +(await p.locator(root).getAttribute('data-pressure')),
            96 / 104,
            0.003,
          ),
      },
    );
    near(+(await p.locator(root).getAttribute('data-pressure')), 0);
  }
  const pressed = await read(p);
  assert.ok(pressed.pins.filter((n) => n.z >= 5).length > 20);
  assert.ok(pressed.pins.some((n) => n.z > 15));
  await act(p, f, 'lift');
  assert.deepEqual(await read(p), pressed);
  await act(p, f, 'view');
  const error = await p.locator(panel('work')).evaluate((g) =>
    Math.max(
      ...Array.from(g.querySelectorAll('[data-pin-index]'), (n) => {
        const base = n.querySelector('line'),
          head = n.querySelector('ellipse');
        return Math.abs(
          +base.getAttribute('y1') -
            +head.getAttribute('cy') -
            0.96 * +n.dataset.height,
        );
      }),
    ),
  );
  near(error, 0);
  await act(p, f, 'block');
  if (keyboard) {
    await act(p, f, sign === 1 ? 'left' : 'right');
    await act(p, f, 'rub');
  } else
    await stroke(p, '[data-pin-block]', [
      [0, -5],
      [sign * 23, 5],
    ]);
  const wiped = await read(p);
  assert.ok(pressed.pins.some((n, i) => n.z > 0 && wiped.pins[i].z === 0));
  assert.ok(wiped.pins.some((n) => n.z > 15));
  assert.ok(wiped.pins.every((n, i) => n.z === 0 || n.z === pressed.pins[i].z));
  if (shape === 'shell') {
    await act(p, f, 'back');
    assert.deepEqual(await read(p), pressed);
  }
  const earned = await read(p);
  await act(p, f, 'put');
  return earned;
}
async function first(p, f) {
  stamp.set(p, await make(p, f, 'shell'));
  assert.equal(await phase(p), 'place');
  assert.equal((await read(p)).shape, 'leaf');
}
async function finish(p, f) {
  const leaf = await make(p, f, 'leaf'),
    shell = stamp.get(p);
  assert.equal(await phase(p), 'gallery');
  if (f === keyboardPress) {
    await act(p, f, 'zoom');
    assert.ok(
      await p
        .locator(button('both'))
        .evaluate((el) => el === document.activeElement),
    );
    await act(p, f, 'both');
    assert.ok(
      await p
        .locator(button('leaf'))
        .evaluate((el) => el === document.activeElement),
    );
  }
  for (const item of [shell, leaf]) {
    assert.deepEqual(await read(p, item.shape), item);
    if (f === keyboardPress) await act(p, f, item.shape);
    else {
      const box = p.locator('[data-pin-tool="' + item.shape + '"]');
      if (await p.evaluate(() => navigator.maxTouchPoints > 0)) await box.tap();
      else await box.click();
    }
    assert.deepEqual(await read(p, 'zoom'), item);
    await act(p, f, 'both');
  }
}
export const pinRelief = {
  root,
  home: button('home'),
  replay: button('replay'),
  start,
  wrong,
  first,
  finish,
  keyboardPress,
};
