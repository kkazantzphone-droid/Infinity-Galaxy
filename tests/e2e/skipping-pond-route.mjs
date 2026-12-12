import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-skip-root]',
  field = '[data-skip-field]';
const action = (id) => '[data-skip-action="' + id + '"]';
const val = (p, k) => p.locator(root).getAttribute('data-' + k);
const hit = (p, f, id) => f(p.locator(action(id)));
const show = (id) => '[data-skip-show="' + id + '"]';
const earned = new WeakMap();
const near = (a, b, tol = 0.08) =>
  assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b);
const reduced = (p) =>
  p.evaluate(
    () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
  );
async function drag(p, from, to, inspect, cancel = false) {
  const target = p.locator(field);
  await target.scrollIntoViewIfNeeded();
  const pts = await target.evaluate(
    (e, [a, b]) =>
      Array.from({ length: 7 }, (_, i) => {
        const s = new window.DOMPoint(
          a[0] + ((b[0] - a[0]) * i) / 6,
          a[1] + ((b[1] - a[1]) * i) / 6,
        ).matrixTransform(e.getScreenCTM());
        return { x: s.x, y: s.y };
      }),
    [from, to],
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0);
  const cd = touch ? await p.context().newCDPSession(p) : null;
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
    for (const pt of pts.slice(1)) {
      if (cd) await finger('touchMove', pt);
      else await p.mouse.move(pt.x, pt.y);
    }
    await target.evaluate(
      () =>
        new Promise((r) =>
          window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
        ),
    );
    if (inspect) await inspect();
    if (cd) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (cd) await cd.detach();
  }
}
function knob(angle) {
  return [
    192 + 37 * Math.cos((angle * Math.PI) / 180),
    343 - 37 * Math.sin((angle * Math.PI) / 180),
  ];
}
async function aim(p, f, pitch, length, launch = true) {
  if (f === keyboardPress) {
    for (const [k, target, up, down, step] of [
      ['pitch', pitch, 'steeper', 'flatter', 6],
      ['length', length, 'longer', 'shorter', 12],
    ]) {
      const initial = Number(await val(p, k)),
        n = Math.round(Math.abs(initial - target) / step);
      for (let i = 0; i < n; i++) await hit(p, f, initial < target ? up : down);
    }
    await hit(p, f, 'launch');
    return;
  }
  const current = Number(await val(p, 'pitch'));
  if (Math.abs(pitch - current) > 0.1)
    await drag(p, knob(current), knob(pitch), async () =>
      near(Number(await val(p, 'pitch')), pitch, 1),
    );
  if (launch)
    await drag(p, [125, 220], [125 + length, 220 + length * 0.12], async () => {
      const stone = p.locator('[data-skip-pebble]');
      near(Number(await stone.getAttribute('data-x')), 125 + length, 1);
      near(
        Number(await stone.getAttribute('data-y')),
        220 + length * 0.12,
        0.3,
      );
    });
}
async function settle(p, f) {
  if (await reduced(p)) {
    for (let i = 0; i < 24 && (await val(p, 'phase')) === 'flight'; i++)
      await hit(p, f, 'step');
  } else
    await p.waitForFunction(
      (sel) => document.querySelector(sel)?.dataset.phase !== 'flight',
      root,
    );
}
async function read(p, id) {
  return p.locator(show(id)).evaluate((g) => ({
    length: Number(g.dataset.length),
    pitch: Number(g.dataset.pitch),
    skin: g.dataset.skin,
    hit: Number(g.dataset.hit),
    ring: Number(g.dataset.ring),
    path: g.querySelector('[data-skip-trace]').getAttribute('d'),
    contacts: Array.from(g.querySelectorAll('[data-skip-contact]'), (c) => [
      c.cx.baseVal.value,
      c.cy.baseVal.value,
      Number(c.dataset.time),
    ]),
  }));
}
async function wrong(p, f) {
  if (f !== keyboardPress) {
    const touch = await p.evaluate(() => navigator.maxTouchPoints > 0);
    if (touch) {
      await drag(p, [125, 220], [157, 224], null, true);
      assert.equal(await val(p, 'phase'), 'aim');
      near(Number(await val(p, 'length')), 60);
    }
    await aim(p, f, 44, 43);
  } else await aim(p, f, 42, 36);
  await settle(p, f);
  assert.equal(await val(p, 'phase'), 'miss');
  const trial = await read(p, 'work');
  assert.equal(trial.contacts.length, 1);
  assert.equal(trial.hit, -1);
  assert.equal(await val(p, 'order'), '');
  await hit(p, f, 'retry');
}
async function make(p, f, lane, prefer) {
  await hit(p, f, lane);
  const skin = prefer ? 'amber' : 'slate';
  await hit(p, f, skin);
  const pitch = lane === 'spiral' && prefer ? 30 : 12,
    length = lane === 'spiral' ? (prefer ? 84 : 72) : prefer ? 36 : 60;
  await aim(p, f, pitch, length);
  await settle(p, f);
  assert.equal(await val(p, 'phase'), 'hit');
  const result = await read(p, 'work');
  assert.equal(result.skin, skin);
  near(result.pitch, pitch, 1);
  near(result.length, length, 1);
  assert.ok(result.hit > 0);
  const x = lane === 'scallop' ? 345 : 488,
    contact = result.contacts[result.hit];
  for (const [, y] of result.contacts) near(y, 265);
  assert.ok(Math.abs(x - contact[0]) <= (lane === 'scallop' ? 16 : 18));
  near(result.ring, contact[2] + Math.abs(x - contact[0]) / 55);
  assert.equal(
    (result.path.match(/ Q /g) ?? []).length,
    result.contacts.length,
  );
  const keep = earned.get(p) ?? {};
  keep[lane] = result;
  earned.set(p, keep);
  await hit(p, f, 'keep');
}
async function first(p, f) {
  const lang = await p.locator(root).evaluate((n) => n.closest('[lang]')?.lang);
  await make(p, f, lang === 'en-GB' ? 'spiral' : 'scallop', false);
}
async function finish(p, f) {
  const a = await val(p, 'order'),
    b = a === 'scallop' ? 'spiral' : 'scallop';
  await make(p, f, b, true);
  assert.equal(await val(p, 'phase'), 'ready');
  await hit(p, f, 'evening');
  assert.equal(await val(p, 'phase'), 'lanterns');
  for (const name of [a, b])
    assert.deepEqual(await read(p, name), earned.get(p)[name]);
  await hit(p, f, 'watch-' + a);
  if (await reduced(p)) {
    assert.ok((await read(p, a)).contacts.length === 0);
    for (
      let i = 0;
      i < 23 && (await read(p, a)).path !== earned.get(p)[a].path;
      i++
    )
      await hit(p, f, 'watch-' + a);
  } else
    await p.waitForFunction(
      ([selector, d]) =>
        document.querySelector(selector)?.getAttribute('d') === d,
      [show(a) + ' [data-skip-trace]', earned.get(p)[a].path],
    );
  assert.deepEqual(await read(p, a), earned.get(p)[a]);
  assert.deepEqual(await read(p, b), earned.get(p)[b]);
}
export const skipping = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root).waitFor();
    assert.equal(await val(p, 'phase'), 'aim');
    assert.equal(await val(p, 'order'), '');
    await p.locator('[data-skip-cue]').waitFor();
  },
  wrong,
  first,
  finish,
};
