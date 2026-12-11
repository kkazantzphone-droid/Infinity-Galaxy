import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-stones-root]',
  field = '[data-stones-field]',
  action = (k) => '[data-stones-action="' + k + '"]',
  piece = (id, where) =>
    '[data-stones-piece="' + id + '"][data-place="' + where + '"]';
const hit = (p, f, k) => f(p.locator(action(k))),
  val = (p, k) => p.locator(root).getAttribute('data-' + k),
  near = (a, b, t = 0.15) => assert.ok(Math.abs(a - b) < t, a + ' vs ' + b);
const heights = {
    slate: 30,
    honey: 27,
    rose: 35,
    moss: 30,
    chalk: 22,
    plum: 34,
  },
  saved = new WeakMap();
async function gesture(p, from, to, assertHeld, cancel = false) {
  const e = p.locator(field);
  await e.scrollIntoViewIfNeeded();
  const pts = await e.evaluate(
    (svg, [a, b]) =>
      Array.from({ length: 8 }, (_, i) => {
        const a1 = new window.DOMPoint(
          a.x + ((b.x - a.x) * i) / 7,
          a.y + ((b.y - a.y) * i) / 7,
        ).matrixTransform(svg.getScreenCTM());
        return { x: a1.x, y: a1.y };
      }),
    [from, to],
  );
  const cdp = (await p.evaluate(() => navigator.maxTouchPoints > 0))
      ? await p.context().newCDPSession(p)
      : null,
    finger = (type, pt) =>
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
    await e.evaluate(
      () =>
        new Promise((r) =>
          window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
        ),
    );
    if (assertHeld) await assertHeld();
    if (cdp) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (cdp) await cdp.detach();
  }
}
async function grab(p, f, id, x, cancel = false) {
  const before = (await val(p, 'stack')).split(',').filter(Boolean),
    top = 231 - before.reduce((n, k) => n + heights[k], 0);
  if (f === keyboardPress) {
    for (let i = 0; i < 6 && (await val(p, 'selection')) !== id; i++)
      await hit(p, f, 'next');
    assert.equal(await val(p, 'selection'), id);
    await hit(p, f, 'pick');
    const carried = p.locator(piece(id, 'hand')),
      fromX = Number(await carried.getAttribute('data-x')),
      n = Math.round((x - fromX) / 8);
    for (let i = 0; i < Math.abs(n); i++)
      await hit(p, f, n > 0 ? 'right' : 'left');
    near(Number(await carried.getAttribute('data-x')), x, 4.1);
    await hit(p, f, 'drop');
  } else {
    const stone = p.locator(piece(id, 'quarry')),
      x0 = Number(await stone.getAttribute('data-x')),
      y0 = Number(await stone.getAttribute('data-y')),
      dy = heights[id] / 2;
    await gesture(
      p,
      { x: x0, y: y0 - dy },
      { x, y: top - 8 - dy },
      async () => {
        const held = p.locator(piece(id, 'hand'));
        near(Number(await held.getAttribute('data-x')), x, 1);
        near(Number(await held.getAttribute('data-y')), top - 8, 1);
      },
      cancel,
    );
  }
  if (!cancel)
    await p.waitForFunction(
      (select) =>
        document.querySelector(select)?.getAttribute('data-phase') !==
        'settling',
      root,
    );
}
async function record(p, scope, place) {
  return p.locator(scope + ' [data-place="' + place + '"]').evaluateAll((gs) =>
    gs.map((g) => ({
      id: g.dataset.stonesPiece,
      x: Number(g.dataset.x),
      y: Number(g.dataset.y),
      outline: g
        .querySelector('polygon[data-stones-shape]')
        .getAttribute('points'),
      fill: g.querySelector('polygon[data-stones-shape]').getAttribute('fill'),
    })),
  );
}
async function wrong(p, f) {
  if (
    f !== keyboardPress &&
    (await p.evaluate(() => navigator.maxTouchPoints > 0))
  ) {
    await grab(p, f, 'slate', 354, true);
    assert.equal(await val(p, 'phase'), 'quarry');
    assert.equal(await val(p, 'stack'), '');
  }
  await grab(p, f, 'slate', 482);
  assert.equal(await val(p, 'phase'), 'fall');
  assert.equal(await val(p, 'stack'), '');
  assert.equal(await val(p, 'note'), 'miss');
  assert.equal(await p.locator('[data-stones-pivot]').count(), 0);
  if (f === keyboardPress) await hit(p, f, 'step');
  await hit(p, f, 'recover');
  assert.equal(await val(p, 'stack'), '');
  assert.equal(await val(p, 'phase'), 'quarry');
}
async function route(p) {
  return (await p.locator(root).evaluate((n) => n.closest('[lang]')?.lang)) ===
    'en-GB'
    ? 'lake'
    : 'ridge';
}

async function keep(p, f, t) {
  const arr = await record(p, root, 'stack');
  assert.equal(arr.length, 3);
  let y = 231;
  for (const s of arr) {
    near(s.y, y);
    y -= heights[s.id];
  }
  const c = await p.locator(root + ' [data-stones-contact]').evaluateAll((gs) =>
    gs.map((g) => ({
      lo: Number(g.dataset.left),
      hi: Number(g.dataset.right),
      com: Number(g.dataset.load),
    })),
  );
  assert.equal(c.length, 3);
  for (const q of c) assert.ok(q.com >= q.lo - 0.001 && q.com <= q.hi + 0.001);
  const by = saved.get(p) ?? {};
  by[t] = arr;
  saved.set(p, by);
  await hit(p, f, 'keep');
}
async function first(p, f) {
  const t = await route(p);
  await hit(p, f, t);
  await grab(p, f, 'slate', 355);
  await grab(p, f, 'honey', 375);
  await grab(p, f, 'rose', 397);
  assert.equal(await val(p, 'phase'), 'fall');
  assert.equal(await val(p, 'stack'), 'slate');
  assert.equal(await val(p, 'fallen'), 'honey,rose');
  const cut = p.locator('[data-stones-cut="1"]');
  assert.ok(
    Number(await cut.getAttribute('data-load')) >
      Number(await cut.getAttribute('data-right')),
  );
  near(
    Number(await cut.getAttribute('data-pivot')),
    Number(await cut.getAttribute('data-right')),
  );
  if (f === keyboardPress) {
    await hit(p, f, 'step');
  } else if (
    await p.evaluate(
      () =>
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
    )
  )
    await hit(p, f, 'step');
  await p.locator(root + '[data-progress="1"]').waitFor();
  for (const id of ['honey', 'rose']) {
    const points = await p.locator(piece(id, 'fall')).evaluate((g) => {
      const m = g.transform.baseVal.consolidate().matrix;
      return [...g.querySelector('polygon[data-stones-shape]').points].map(
        (v) => ({
          x: m.a * v.x + m.c * v.y + m.e,
          y: m.b * v.x + m.d * v.y + m.f,
        }),
      );
    });
    const feet = points.filter((v) => Math.abs(v.y - 274) < 0.02);
    assert.equal(feet.length, 2);
    assert.ok(Math.abs(feet[0].x - feet[1].x) > 25);
  }
  await hit(p, f, 'recover');
  assert.equal(await val(p, 'stack'), 'slate');
  const rest = t === 'lake' ? ['rose', 'moss'] : ['honey', 'plum'];
  await grab(p, f, rest[0], 347);
  await grab(p, f, rest[1], 355);
  await keep(p, f, t);
  assert.equal(await val(p, 'order'), t);
}
async function finish(p, f) {
  const first = await val(p, 'order'),
    t = first === 'lake' ? 'ridge' : 'lake',
    remaining =
      t === 'ridge' ? ['plum', 'honey', 'chalk'] : ['moss', 'chalk', 'rose'];
  await grab(p, f, remaining[0], 363);
  await hit(p, f, 'undo');
  assert.equal(await val(p, 'stack'), '');
  await hit(p, f, 'back');
  assert.equal(await val(p, 'phase'), 'quarry');
  await grab(p, f, remaining[0], 363);
  await grab(p, f, remaining[1], 357);
  await grab(p, f, remaining[2], 349);
  await keep(p, f, t);
  assert.equal(await val(p, 'order'), first + ',' + t);
  await hit(p, f, 'trail');
  for (const k of [first, t]) {
    const display = '[data-stones-display="' + k + '"]';
    assert.deepEqual(await record(p, display, 'kept'), saved.get(p)[k]);
    await hit(p, f, 'visit-' + k);
    await p.locator(display + ' [data-stones-firefly]').waitFor();
  }
}
export const stones = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root).waitFor();
    assert.equal(await val(p, 'phase'), 'quarry');
    assert.equal(await val(p, 'stack'), '');
    assert.equal(await val(p, 'order'), '');
    await p.locator('[data-stones-cue]').waitFor();
  },
  wrong,
  first,
  finish,
};
