import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-treetop-telephone]';
const action = (id) => '[data-phone-action="' + id + '"]';
const part = (id) => '[data-phone-part="' + id + '"]';
const routes = new WeakMap();
const use = (page, press, id) => press(page.locator(action(id)));
const close = (x, y, tolerance = 0.1) =>
  assert.ok(Math.abs(x - y) < tolerance, `${x} versus ${y}`);

async function state(page) {
  return page.locator(root).evaluate((b) => ({
    phase: b.dataset.phonePhase,
    who: b.dataset.phoneNeighbour,
    result: b.dataset.phoneResult,
    length: Number(b.dataset.phoneLength),
    x: Number(b.dataset.phoneX),
    y: Number(b.dataset.phoneY),
    beats: Number(b.dataset.phoneBeats),
    progress: Number(b.dataset.phoneProgress),
  }));
}

async function point(page, selector, dx = 0, dy = 0) {
  const scene = page.locator('[data-phone-scene]');
  await scene.scrollIntoViewIfNeeded();
  return page.locator(selector).evaluate(
    (g, [x, y]) => {
      const box = g.getBBox();
      const p = new window.DOMPoint(
        box.x + box.width / 2 + x,
        box.y + box.height / 2 + y,
      ).matrixTransform(g.getScreenCTM());
      return { x: p.x, y: p.y };
    },
    [dx, dy],
  );
}

async function drag(page, points, { cancel = false, held } = {}) {
  const [a, ...rest] = points;
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const client = touch ? await page.context().newCDPSession(page) : null;
  const send = (type, at) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: at ? [{ ...at, radiusX: 2, radiusY: 2 }] : [],
    });
  try {
    if (client) await send('touchStart', a);
    else {
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
    }
    for (const position of rest) {
      if (client) await send('touchMove', position);
      else await page.mouse.move(position.x, position.y);
    }
    if (held) {
      await page.evaluate(() =>
        Promise.race([
          new Promise((resolve) =>
            window.requestAnimationFrame(() =>
              window.requestAnimationFrame(resolve),
            ),
          ),
          new Promise((resolve) => window.setTimeout(resolve, 150)),
        ]),
      );
      await held();
    }
    if (client) await send(cancel ? 'touchCancel' : 'touchEnd');
    else {
      assert.ok(!cancel);
      await page.mouse.up();
    }
  } finally {
    await client?.detach();
  }
}

export async function carryReceiver(page, dx, dy, options = {}) {
  const a = await point(page, part('receiver')),
    b = await point(page, part('receiver'), dx, dy);
  const points = Array.from({ length: 9 }, (_, i) => ({
    x: a.x + ((b.x - a.x) * i) / 8,
    y: a.y + ((b.y - a.y) * i) / 8,
  }));
  await drag(page, points, options);
}

async function windReel(page) {
  const reel = page.locator(part('reel'));
  await page.locator('[data-phone-scene]').scrollIntoViewIfNeeded();
  const centre = await reel.evaluate((g) => ({
    x: g.getScreenCTM().e,
    y: g.getScreenCTM().f,
  }));
  const points = await reel.evaluate((g) =>
    Array.from({ length: 25 }, (_, i) => {
      const angle = 2.44 + (2.88 * i) / 24;
      const at = new window.DOMPoint(
        31 * Math.cos(angle),
        31 * Math.sin(angle),
      ).matrixTransform(g.getScreenCTM());
      return { x: at.x, y: at.y };
    }),
  );
  await drag(page, points, {
    held: async () => {
      const held = await reel.evaluate((g) => ({
        x: g.getScreenCTM().e,
        y: g.getScreenCTM().f,
      }));
      close(held.x, centre.x, 0.6);
      close(held.y, centre.y, 0.6);
    },
  });
}

async function ring(page, press, outcome) {
  if (press === keyboardPress) await use(page, press, 'send');
  else await press(page.locator(part('sender')));
  const reduced = await page.evaluate(
    () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
  );
  if (reduced) {
    for (let i = 0; i < 10 && (await state(page)).phase === 'sending'; i++)
      await use(page, press, 'step');
  }
  await page
    .locator(
      root +
        '[data-phone-result="' +
        outcome +
        '"]:not([data-phone-phase="sending"])',
    )
    .waitFor();
}

async function deliver(page, press, neighbour, observe) {
  const before = await state(page);
  assert.equal(before.who, neighbour);
  assert.equal(before.phase, 'rig');
  const savedIndicator = page.locator('[data-flight-code]').first();
  const saved =
    (await savedIndicator.count()) > 0 &&
    (await savedIndicator.textContent()) !== 'IG1-H-0-D';
  const robin = neighbour === 'robin';
  if (press !== keyboardPress && robin) await windReel(page);
  else
    for (let i = 0; i < 3; i++) {
      if (press === keyboardPress) await use(page, press, 'wind');
      else await press(page.locator(part('reel')));
    }
  close((await state(page)).length, before.length - 72, 2);
  await ring(page, press, 'twig');
  await observe?.(neighbour + '-twig-contact');
  const beats = robin ? (saved ? 3 : 2) : saved ? 2 : 3;
  await use(page, press, ['one', 'two', 'three'][beats - 1]);
  const count = saved ? 4 : 3;
  let dx = 0,
    dy = (robin ? -1 : 1) * 32 * count;
  if (press === keyboardPress) {
    for (let i = 0; i < count; i++)
      await use(page, press, robin ? 'up' : 'down');
  } else {
    dx = saved ? 7 : -9;
    dy += robin ? 4 : -5;
    await carryReceiver(page, dx, dy);
  }
  const aimed = await state(page);
  close(aimed.x, before.x + dx, 2);
  close(aimed.y, before.y + dy, 2);
  assert.equal(aimed.beats, beats);
  await ring(page, press, 'heard');
  if (press === keyboardPress)
    assert.ok(
      await page
        .locator(action(robin ? 'next' : 'show'))
        .evaluate((el) => el === document.activeElement),
    );
  await observe?.(neighbour + '-heard-own-pattern');
  return aimed;
}

export const telephone = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page
      .locator(root + '[data-phone-phase="rig"][data-phone-neighbour="robin"]')
      .waitFor();
    assert.equal((await state(page)).beats, 1);
  },
  async wrong(page, press, observe) {
    const before = await state(page);
    await ring(page, press, 'slack');
    const after = await state(page);
    close(after.length, before.length);
    close(after.x, before.x);
    close(after.y, before.y);
    await observe?.('call-lost-on-slack-cord');
  },
  async first(page, press, observe) {
    const robin = await deliver(page, press, 'robin', observe);
    routes.set(page, { robin });
    await use(page, press, 'next');
    await page
      .locator(root + '[data-phone-phase="rig"][data-phone-neighbour="mouse"]')
      .waitFor();
  },
  async finish(page, press, observe) {
    const records = routes.get(page);
    records.mouse = await deliver(page, press, 'mouse', observe);
    await use(page, press, 'show');
    await page.locator(root + '[data-phone-phase="village"]').waitFor();
    for (const [neighbour, line] of Object.entries(records)) {
      const saved = page.locator('[data-phone-keepsake="' + neighbour + '"]');
      for (const field of ['x', 'y', 'length', 'beats'])
        close(Number(await saved.getAttribute('data-' + field)), line[field]);
      await use(page, press, 'play-' + neighbour);
    }
    await observe?.('two-working-lines-at-the-village');
    return records;
  },
};
