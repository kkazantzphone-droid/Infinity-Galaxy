import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-table-root]',
  field = '[data-table-field]',
  action = (id) => '[data-table-action="' + id + '"]',
  call = (p, f, id) => f(p.locator(action(id))),
  active = (p) => p.locator(field + ' [data-table-drawing]').first(),
  earned = new WeakMap();
const near = (x, y, t = 0.08) =>
  assert.ok(Math.abs(x - y) < t, x + ' versus ' + y);
const paint = (p) =>
  p
    .locator(field)
    .evaluate(
      () =>
        new Promise((r) =>
          window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
        ),
    );
async function snapshot(d) {
  return d.evaluate((n) => ({
    shims: n.dataset.shims,
    delta: +n.dataset.delta,
    flat: n.dataset.flat,
    top: n.querySelector('[data-table-top]').getAttribute('points'),
    legs: Array.from(n.querySelectorAll('[data-table-leg]'), (l) =>
      l.querySelector('path').getAttribute('d'),
    ),
    bearings: Array.from(n.querySelectorAll('[data-table-bearing]'), (l) => ({
      gap: +l.dataset.gap,
      load: +l.dataset.load,
      wedge: l.querySelector('[data-table-wedge]').getAttribute('d'),
    })),
    serving:
      n
        .querySelector('[data-table-serving]')
        ?.outerHTML.replace(/<rect data-table-food-grip[^>]+><\/rect>/, '') ??
      '',
  }));
}
async function drag(p, type, index, delta, { cancel = false, held } = {}) {
  const stage = p.locator(field);
  await stage.scrollIntoViewIfNeeded();
  const sel =
    type === 'food'
      ? '[data-table-serving]'
      : type === 'shim'
        ? '[data-table-handle="' + index + '"]'
        : '[data-table-corner="' + index + '"]';
  const pts = await stage.evaluate(
    (svg, [sel, type, delta]) => {
      const el = svg.querySelector(sel),
        x = +el.dataset.x + 3,
        y =
          +el.dataset.y +
          (type === 'food' ? (window.innerWidth <= 360 ? -76 : -24) : 1);
      return [0, 0.5, 1].map((f) => {
        const at = new window.DOMPoint(
          x + delta.x * f,
          y + delta.y * f,
        ).matrixTransform(svg.getScreenCTM());
        return { x: at.x, y: at.y };
      });
    },
    [sel, type, delta],
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    cd = touch ? await p.context().newCDPSession(p) : null;
  const finger = (type, at) =>
    cd.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
  try {
    const [a, m, z] = pts;
    if (cd) await finger('touchStart', a);
    else {
      await p.mouse.move(a.x, a.y);
      await p.mouse.down();
    }
    if (cd) await finger('touchMove', m);
    else await p.mouse.move(m.x, m.y);
    await paint(p);
    if (held) await held();
    if (cd) {
      await finger('touchMove', z);
      await finger(cancel ? 'touchCancel' : 'touchEnd');
    } else {
      await p.mouse.move(z.x, z.y);
      await p.mouse.up();
    }
  } finally {
    if (cd) await cd.detach();
  }
}
async function start(p) {
  await p.locator(root + '[data-table-phase=work][data-kind=tea]').waitFor();
  const a = await snapshot(active(p));
  for (const selector of [
    '[data-table-food-grip]',
    '[data-table-grip="3"]',
    '[data-table-press="3"]',
  ]) {
    const box = await p.locator(selector).boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44);
  }
  assert.equal(a.shims, '0,0,0,0');
  assert.deepEqual(
    a.bearings.map((q) => q.gap),
    [0, 0, 0, 18],
  );
}
async function wrong(p, f) {
  const d = active(p),
    a = await snapshot(d);
  assert.ok(await p.locator(action('place')).isDisabled());
  if (f !== keyboardPress) {
    await drag(p, 'food', 0, { x: -145, y: -173 });
    assert.equal(await p.locator(root).getAttribute('data-note'), 'miss');
    if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
      await drag(
        p,
        'shim',
        3,
        { x: 20, y: 0 },
        {
          cancel: true,
          held: async () =>
            near(
              +(await d.getAttribute('data-shims')).split(',')[3],
              (10 * 24) / 56,
            ),
        },
      );
      assert.equal(await d.getAttribute('data-shims'), a.shims);
    }
    await drag(
      p,
      'press',
      3,
      { x: 0, y: 20 },
      {
        held: async () => {
          const l = +(await d.getAttribute('data-lean'));
          assert.ok(l > 0.25 && l < 0.85);
        },
      },
    );
  } else await call(p, f, 'push');
  const pushed = await snapshot(d);
  assert.notEqual(pushed.top, a.top);
  assert.deepEqual(
    pushed.bearings.map((q) => q.gap),
    [0, 18, 0, 0],
  );
  near(pushed.bearings[1].load, 0);
  assert.ok(pushed.bearings[3].load > 0.6);
  await call(p, f, 'undo');
  assert.deepEqual((await snapshot(d)).top, a.top);
}
async function build(p, f, k, split) {
  await call(p, f, k);
  const d = active(p),
    total = k === 'tea' ? 18 : 24,
    i = k === 'tea' ? 3 : 2,
    other = k === 'tea' ? 1 : 0;
  const pairs = split
    ? [
        [i, 6],
        [other, total - 6],
      ]
    : [[i, total]];
  for (const [j, n] of pairs) {
    if (f === keyboardPress) {
      await call(p, f, 'c' + j);
      for (let z = 0; z < n / 6; z++) await call(p, f, 'insert');
    } else {
      await drag(
        p,
        'shim',
        j,
        { x: (56 * n) / 24, y: 0 },
        {
          held: async () =>
            near(+(await d.getAttribute('data-shims')).split(',')[j], n / 2),
        },
      );
    }
  }
  const level = await snapshot(d);
  assert.equal(level.flat, 'true');
  assert.deepEqual(
    level.bearings.map((q) => q.gap),
    [0, 0, 0, 0],
  );
  if (f === keyboardPress) {
    await call(p, f, 'place');
    if (split) await call(p, f, 'move');
  } else {
    const tip = await d.locator('[data-table-corner]').evaluateAll(
      (cs, [u, v]) => {
        const p = cs.map((n) => [+n.dataset.x, +n.dataset.y]),
          w = [
            (1 - u) * (1 - v),
            (1 + u) * (1 - v),
            (1 + u) * (1 + v),
            (1 - u) * (1 + v),
          ];
        return {
          x: p.reduce((s, n, i) => s + (n[0] * w[i]) / 4, 0),
          y: p.reduce((s, n, i) => s + (n[1] * w[i]) / 4, 0),
        };
      },
      split ? [0.51, -0.26] : [-0.43, 0.34],
    );
    await drag(
      p,
      'food',
      0,
      { x: tip.x - 509, y: tip.y - 353 },
      {
        held: async () => {
          const tray = d.locator('[data-table-serving]');
          near(+(await tray.getAttribute('data-x')), (tip.x + 509) / 2);
          near(+(await tray.getAttribute('data-y')), (tip.y + 353) / 2);
        },
      },
    );
    const tray = d.locator('[data-table-serving]');
    near(+(await tray.getAttribute('data-u')), split ? 0.51 : -0.43, 0.003);
    near(+(await tray.getAttribute('data-v')), split ? -0.26 : 0.34, 0.003);
  }
  const pic = await snapshot(d);
  await call(p, f, 'keep');
  return pic;
}
async function first(p, f) {
  const lang = await p.locator(root).evaluate((n) => n.closest('[lang]')?.lang),
    k = lang === 'de-DE' ? 'cake' : 'tea';
  const pic = await build(p, f, k, false);
  earned.set(p, { k, pic });
  assert.equal(await p.locator(root).getAttribute('data-kept'), k);
}
async function finish(p, f) {
  const a = earned.get(p),
    other = a.k === 'tea' ? 'cake' : 'tea',
    b = await build(p, f, other, true);
  await call(p, f, 'picnic');
  assert.equal(
    await p.locator(root).getAttribute('data-kept'),
    a.k + ',' + other,
  );
  for (const [k, pic] of [
    [a.k, a.pic],
    [other, b],
  ]) {
    const pane = p.locator('[data-table-picture="' + k + '"]');
    assert.deepEqual(await snapshot(pane.locator('[data-table-drawing]')), pic);
    if (f === keyboardPress) await call(p, f, 'view-' + k);
    else await f(pane.locator('[data-table-view]'));
    assert.deepEqual(
      await snapshot(
        p.locator('[data-table-zoom="' + k + '"] [data-table-drawing]'),
      ),
      pic,
    );
    await call(p, f, 'both');
  }
}
export const wobbleTable = {
  root,
  home: action('home'),
  replay: action('replay'),
  start,
  wrong,
  first,
  finish,
  keyboardPress,
};
