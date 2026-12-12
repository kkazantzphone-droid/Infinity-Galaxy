import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-comet-root]',
  field = '[data-comet-field]';
const action = (id) => '[data-comet-action="' + id + '"]',
  show = (id) => '[data-comet-show="' + id + '"]';
const val = (p, k) => p.locator(root).getAttribute('data-' + k),
  hit = (p, f, id) => f(p.locator(action(id)));
const earned = new WeakMap();
async function checkHitArea(button) {
  const box = await button.boundingBox();
  assert.ok(
    box && box.width >= 44 && box.height >= 44,
    'Pictured button fits a fingertip',
  );
}
const near = (a, b, tol = 0.08) =>
  assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b);
const reduced = (p) =>
  p.evaluate(
    () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
  );
async function point(p) {
  return [Number(await val(p, 'moon-x')), Number(await val(p, 'moon-y'))];
}
async function stroke(p, from, to, held, cancel = false) {
  const el = p.locator(field);
  await el.scrollIntoViewIfNeeded();
  const pts = await el.evaluate(
    (e, [a, b]) =>
      Array.from({ length: 7 }, (_, i) => {
        const pp = new window.DOMPoint(
          a[0] + ((b[0] - a[0]) * i) / 6,
          a[1] + ((b[1] - a[1]) * i) / 6,
        ).matrixTransform(e.getScreenCTM());
        return { x: pp.x, y: pp.y };
      }),
    [from, to],
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    cd = touch ? await p.context().newCDPSession(p) : null;
  const finger = (type, point) =>
    cd.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: point ? [point] : [],
    });
  try {
    if (cd) await finger('touchStart', pts[0]);
    else {
      await p.mouse.move(pts[0].x, pts[0].y);
      await p.mouse.down();
    }
    for (let i = 1; i < pts.length; i++) {
      if (cd) await finger('touchMove', pts[i]);
      else await p.mouse.move(pts[i].x, pts[i].y);
      if (i === 3 && held) {
        await el.evaluate(
          () =>
            new Promise((r) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(r),
              ),
            ),
        );
        await held();
      }
    }
    if (cd) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (cd) await cd.detach();
  }
}

async function position(p, f, target, cancel = false) {
  const base = await point(p);
  if (f === keyboardPress) {
    for (const [j, lo, hi, amount] of [
      [0, 'left', 'right', 24],
      [1, 'up', 'down', 20],
    ]) {
      const n = Math.abs(base[j] - target[j]) / amount;
      assert.ok(Number.isInteger(n));
      for (let i = 0; i < n; i++)
        await hit(p, f, base[j] > target[j] ? lo : hi);
    }
  } else {
    const offset = [9, -6];
    await stroke(
      p,
      base.map((v, i) => v + offset[i]),
      target.map((v, i) => v + offset[i]),
      async () => {
        const held = await point(p);
        for (let i = 0; i < 2; i++)
          near(held[i], (base[i] + target[i]) / 2, 0.3);
      },
      cancel,
    );
  }
  const after = await point(p);
  for (let i = 0; i < 2; i++) near(after[i], cancel ? base[i] : target[i], 0.3);
}
async function fire(p, f) {
  if (f === keyboardPress) await hit(p, f, 'launch');
  else await f(p.locator('[data-comet-launcher] button'));
  assert.equal(await val(p, 'phase'), 'flight');
}
async function settle(p, f) {
  if (await reduced(p)) {
    for (let i = 0; i < 26 && (await val(p, 'phase')) === 'flight'; i++)
      await hit(p, f, 'step');
  } else
    await p.waitForFunction(
      (s) => document.querySelector(s)?.dataset.phase !== 'flight',
      root,
    );
}
async function read(p, id = 'work') {
  return p.locator(show(id)).evaluate((g) => ({
    x: +g.dataset.moonX,
    y: +g.dataset.moonY,
    hit: g.dataset.hit,
    count: +g.dataset.count,
    wake: +g.dataset.wake,
    frame: +g.dataset.frame,
    path: g.querySelector('[data-comet-trace]').getAttribute('d'),
    ribbon: g.querySelector('[data-comet-ribbon]')?.getAttribute('d') ?? null,
    probe: [...['x', 'y', 'vx', 'vy']].map((k) =>
      Number(g.querySelector('[data-comet-probe]').getAttribute('data-' + k)),
    ),
  }));
}
async function wrong(p, f) {
  if (
    f !== keyboardPress &&
    (await p.evaluate(() => navigator.maxTouchPoints > 0))
  )
    await position(p, f, [269, 146], true);
  await fire(p, f);
  await hit(p, f, 'step');
  const partial = await read(p);
  assert.ok(partial.frame > 0 && partial.frame < partial.count - 1);
  await hit(p, f, 'rewind');
  assert.equal(await val(p, 'phase'), 'aim');
  assert.equal(
    await p.locator('[data-comet-ghost]').getAttribute('d'),
    partial.path,
  );
  await fire(p, f);
  await settle(p, f);
  assert.equal(await val(p, 'result'), 'moon');
  const stop = await read(p);
  near(Math.hypot(stop.probe[0] - stop.x, stop.probe[1] - stop.y), 23);
  await hit(p, f, 'rewind');
  await position(p, f, [300, 80]);
  await fire(p, f);
  await settle(p, f);
  assert.equal(await val(p, 'phase'), 'miss');
  assert.equal(await val(p, 'result'), 'past');
  await hit(p, f, 'rewind');
}
async function make(p, f, star, alt) {
  const m =
    f === keyboardPress
      ? star === 'gold'
        ? [300, 140]
        : [324, 260]
      : star === 'gold'
        ? alt
          ? [302, 154]
          : [284, 139]
        : alt
          ? [316, 260]
          : [283, 274];
  await position(p, f, m);
  await fire(p, f);
  await settle(p, f);
  assert.equal(await val(p, 'phase'), 'hit');
  const result = await read(p);
  assert.equal(result.hit, star);
  assert.equal(result.frame, result.count - 1);
  assert.equal(result.ribbon, result.path);
  assert.ok(result.path.startsWith('M120.00 200.00 L'));
  assert.ok(result.wake > 20);
  assert.ok(Math.abs(result.probe[3]) > 10);
  near(result.x, m[0], 0.3);
  near(result.y, m[1], 0.3);
  const slider = p.locator('[data-comet-scrub]');
  await slider.focus();
  await p.keyboard.press('Home');
  assert.equal(await val(p, 'phase'), 'flight');
  assert.equal((await read(p)).frame, 0);
  assert.deepEqual((await read(p)).probe, [120, 200, 92, 0]);
  await p.keyboard.press('End');
  assert.deepEqual(await read(p), result);
  const ours = earned.get(p) ?? {};
  ours[star] = result;
  earned.set(p, ours);
  await hit(p, f, 'keep');
  const next = (await val(p, 'phase')) === 'ready' ? 'show' : 'launch';
  assert.ok(
    await p
      .locator(action(next))
      .evaluate((el) => document.activeElement === el),
  );
}
async function first(p, f) {
  const lang = await p.locator(root).evaluate((n) => n.closest('[lang]')?.lang);
  await make(p, f, lang === 'en-GB' ? 'ice' : 'gold', false);
}
async function finish(p, f) {
  const a = await val(p, 'order'),
    b = a === 'gold' ? 'ice' : 'gold';
  await make(p, f, b, true);
  assert.equal(await val(p, 'phase'), 'ready');
  await hit(p, f, 'show');
  for (const k of [a, b]) {
    await checkHitArea(p.locator('[data-comet-mount="' + k + '"] button'));
    assert.deepEqual(await read(p, k), earned.get(p)[k]);
  }
  await hit(p, f, 'watch-' + a);
  if (await reduced(p)) {
    assert.equal((await read(p, a)).frame, 0);
    for (
      let n = 0;
      n < 26 && (await read(p, a)).frame < earned.get(p)[a].frame;
      n++
    )
      await hit(p, f, 'watch-' + a);
  } else
    await p.waitForFunction(
      ([selector, end]) =>
        +document.querySelector(selector).dataset.frame === end,
      [show(a), earned.get(p)[a].frame],
    );
  assert.deepEqual(await read(p, a), earned.get(p)[a]);
  assert.deepEqual(await read(p, b), earned.get(p)[b]);
}
export const cometRibbon = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root).waitFor();
    assert.equal(await val(p, 'phase'), 'aim');
    assert.equal(await val(p, 'order'), '');
    await p.locator('[data-comet-cue]').waitFor();
    await checkHitArea(p.locator('[data-comet-launcher] button'));
  },
  wrong,
  first,
  finish,
};
