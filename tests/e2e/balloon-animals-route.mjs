import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-balloon-root]',
  field = '[data-balloon-field]',
  action = (k) => '[data-balloon-action="' + k + '"]',
  puppet = (t) => '[data-balloon-puppet="' + t + '"]';
const val = (p, k) => p.locator(root).getAttribute('data-' + k),
  btn = (p, f, k) => f(p.locator(action(k)));
const cache = new WeakMap();
async function input(p, world, { held, cancel = false } = {}) {
  const svg = p.locator(field);
  await svg.scrollIntoViewIfNeeded();
  const pts = await svg.evaluate(
    (e, vs) =>
      vs.map((v) => {
        const a = new window.DOMPoint(v.x, v.y).matrixTransform(
          e.getScreenCTM(),
        );
        return { x: a.x, y: a.y };
      }),
    world,
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    cdp = touch ? await p.context().newCDPSession(p) : null;
  const finger = (type, pt) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: pt ? [{ ...pt, radiusX: 2, radiusY: 2 }] : [],
    });
  try {
    if (cdp) await finger('touchStart', pts[0]);
    else {
      await p.mouse.move(pts[0].x, pts[0].y);
      await p.mouse.down();
    }
    for (const pt of pts.slice(1)) {
      if (cdp) await finger('touchMove', pt);
      else await p.mouse.move(pt.x, pt.y, { steps: 2 });
    }
    if (held) {
      await svg.evaluate(
        () =>
          new Promise((res) =>
            window.requestAnimationFrame(() =>
              window.requestAnimationFrame(res),
            ),
          ),
      );
      await held();
    }
    if (cdp) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (cdp) await cdp.detach();
  }
}
const near = (x, y, n = 0.13) => assert.ok(Math.abs(x - y) < n, x + ' vs ' + y);
function between(a, b) {
  return Array.from({ length: 7 }, (_, i) => ({
    x: a.x + ((b.x - a.x) * i) / 6,
    y: a.y + ((b.y - a.y) * i) / 6,
  }));
}
async function lengths(p) {
  const v = await val(p, 'lengths');
  return v ? v.split(',').map(Number) : [];
}
async function pinchAt(p, f, length) {
  const before = await lengths(p);
  if (f === keyboardPress) {
    const current = 88,
      n = Math.round((length - current) / 8);
    for (let i = 0; i < Math.abs(n); i++)
      await btn(p, f, n > 0 ? 'more' : 'less');
    await btn(p, f, 'pinch');
  } else
    await input(p, [
      { x: 160 + before.reduce((a, b) => a + b, 0) + length, y: 210 },
    ]);
  const after = await lengths(p);
  assert.equal(after.length, before.length + 1);
  near(after.at(-1), length, 1.2);
}
async function coords(p, side) {
  const r = {
      x: Number(await val(p, 'root-x')),
      y: Number(await val(p, 'root-y')),
    },
    g = p.locator('[data-balloon-grip="' + side + '"]');
  return {
    r,
    start: {
      x: r.x + Number(await g.getAttribute('data-x')),
      y: r.y + Number(await g.getAttribute('data-y')),
    },
  };
}
async function fold(p, f, side, miss = false) {
  if (f === keyboardPress) {
    await btn(p, f, side);
    return;
  }
  const { r, start } = await coords(p, side),
    target = miss ? { x: r.x + (side === 'left' ? -35 : 35), y: r.y - 18 } : r;
  const touchPad = (await p.evaluate(() => navigator.maxTouchPoints > 0))
    ? 28
    : 0;
  const grip = { x: start.x, y: start.y + touchPad };
  const moves = between(grip, { x: target.x, y: target.y + touchPad });
  if (touchPad)
    moves.splice(
      1,
      0,
      { x: grip.x, y: grip.y + 18 },
      { x: grip.x, y: grip.y + 29 },
    );
  await input(p, moves, {
    held: async () => {
      const l = await lengths(p),
        got = await p
          .locator('[data-balloon-line="' + side + '"]')
          .evaluate((path) => {
            const n = path.getTotalLength(),
              q = path.getPointAtLength(n);
            return { n, x: q.x, y: q.y };
          });
      near(got.n, l[side === 'left' ? 0 : 1], 0.2);
      near(got.x, target.x - r.x, 1.1);
      near(got.y, target.y - r.y, 1.1);
    },
  });
}
async function crank(p, f, sign, weak = false) {
  if (f === keyboardPress) {
    await btn(p, f, sign > 0 ? 'right-turn' : 'left-turn');
    if (!weak) await btn(p, f, sign > 0 ? 'right-turn' : 'left-turn');
    await btn(p, f, 'let-go');
    return;
  }
  const r = {
      x: Number(await val(p, 'root-x')),
      y: Number(await val(p, 'root-y')),
    },
    deg = weak ? 65 : 169,
    pts = Array.from({ length: 12 }, (_, i) => {
      const a = (sign * deg * i * Math.PI) / (11 * 180);
      return { x: r.x + 35 * Math.cos(a), y: r.y + 35 * Math.sin(a) };
    });
  await input(p, pts, {
    held: async () => near(Number(await val(p, 'twist')), sign * deg, 1.5),
  });
}
async function shape(p, t) {
  return p.locator(puppet(t)).evaluate((el) => ({
    ink: el.dataset.ink,
    twist: el.dataset.twist,
    lengths: el.dataset.lengths,
    lines: [...el.querySelectorAll('[data-balloon-line]')].map((e) => [
      e.dataset.balloonLine,
      e.getAttribute('d'),
      e.getAttribute('stroke'),
      e.getTotalLength(),
    ]),
    layers: [...el.querySelectorAll('[data-balloon-lobe]')].map((g) => [
      g.dataset.balloonLobe,
      g.getAttribute('transform'),
    ]),
    face: el
      .querySelector('[data-balloon-face]')
      ?.getAttribute('data-balloon-face'),
  }));
}
async function lead(p) {
  const lang = await p.locator(root).evaluate((n) => n.closest('[lang]')?.lang);
  return lang === 'en-GB' ? 'rabbit' : 'butterfly';
}
async function wrong(p, f) {
  if (f !== keyboardPress) {
    await input(p, [{ x: 405, y: 70 }]);
    assert.equal(await val(p, 'note'), 'first');
    await input(p, [{ x: 184, y: 210 }]);
    assert.equal(await val(p, 'note'), 'short');
    assert.deepEqual(await lengths(p), []);
  }
  await pinchAt(p, f, 80);
  await btn(p, f, 'undo');
  assert.deepEqual(await lengths(p), []);
}
async function make(p, f, t, first) {
  await btn(p, f, t);
  const ink = first ? 'gold' : t === 'rabbit' ? 'blue' : 'coral';
  await btn(p, f, ink);
  const l = first ? 72 : 112,
    r = first ? 112 : 80;
  await pinchAt(p, f, l);
  await pinchAt(p, f, r);
  assert.equal(await val(p, 'phase'), 'bend');
  const a = first ? 'left' : 'right',
    b = first ? 'right' : 'left';
  if (f !== keyboardPress) {
    await fold(p, f, a, true);
    assert.equal(await val(p, 'joined'), '');
    assert.equal(await val(p, 'note'), 'near');
  }
  await fold(p, f, a);
  assert.equal(await val(p, 'joined'), a);
  await fold(p, f, b);
  assert.equal(await val(p, 'phase'), 'twist');
  const sign = first ? -1 : 1;
  await crank(p, f, -sign, true);
  assert.equal(await val(p, 'note'), 'loose');
  assert.equal(await val(p, 'twist'), '0');
  await p.locator(root + '[data-spring=""]').waitFor();
  await crank(p, f, sign);
  assert.equal(await val(p, 'phase'), 'locked');
  assert.equal(await val(p, 'twist'), String(sign * 180));
  const model = await shape(p, t);
  assert.equal(model.face, t);
  assert.equal(model.ink, ink);
  near(
    model.lines.map((line) => line[3]).reduce((total, n) => total + n, 0),
    330,
    0.4,
  );
  const saved = cache.get(p) ?? {};
  saved[t] = model;
  cache.set(p, saved);
  await btn(p, f, 'keep');
}
async function first(p, f) {
  const t = await lead(p);
  await make(p, f, t, true);
  assert.equal(await val(p, 'order'), t);
}
async function finish(p, f) {
  const a = await val(p, 'order'),
    b = a === 'rabbit' ? 'butterfly' : 'rabbit';
  await make(p, f, b, false);
  assert.equal(await val(p, 'order'), a + ',' + b);
  await btn(p, f, 'show');
  assert.equal(await val(p, 'phase'), 'show');
  for (const t of [a, b]) {
    assert.deepEqual(await shape(p, t), cache.get(p)[t]);
    await btn(p, f, t);
    assert.deepEqual(await shape(p, t), cache.get(p)[t]);
  }
}
export const balloon = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root).waitFor();
    assert.equal(await val(p, 'phase'), 'pinch');
    assert.equal(await val(p, 'order'), '');
    assert.equal(await p.locator('[data-balloon-range]').count(), 1);
    assert.deepEqual(await lengths(p), []);
  },
  wrong,
  first,
  finish,
};
