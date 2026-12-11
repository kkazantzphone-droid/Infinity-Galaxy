import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-swing-root]',
  work = '[data-swing-work]',
  item = (id) => '[data-swing-action="' + id + '"]';
const call = (p, f, id) => f(p.locator(item(id))),
  attr = (p, key) => p.locator(root).getAttribute('data-' + key),
  earned = new WeakMap();
const afterPaint = (n) =>
  n.evaluate(
    () =>
      new Promise((r) =>
        window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
      ),
  );
async function painted(rope) {
  return rope.evaluate((n) => ({
    start: n.dataset.start,
    rows: Array.from(n.querySelectorAll('[data-swing-row]'), (row) => ({
      side: row.dataset.side,
      before: row.dataset.before,
      after: row.dataset.after,
      bands: Array.from(row.querySelectorAll('[data-swing-band]'), (band) => ({
        colour: band.dataset.swingBand,
        role: band.dataset.role,
        d: band.querySelector('[data-swing-path]').getAttribute('d'),
        paint: band.querySelector('[data-swing-path]').getAttribute('stroke'),
      })),
    })),
  }));
}
async function drag(p, side, result = 'land') {
  const from = side === 'left' ? -108 : 108,
    to = result === 'short' ? from * 0.75 : side === 'left' ? 22 : -22,
    slot = side === 'left' ? 0 : 2,
    board = p.locator(work);
  await board.scrollIntoViewIfNeeded();
  const view = await board.evaluate(
    (g, [from, to]) =>
      [
        [from + 6, 250],
        [from + (to - from) / 2 + 6, 234],
        [to + 6, 218],
      ].map(([x, y]) => {
        const s = new window.DOMPoint(x, y).matrixTransform(g.getScreenCTM());
        return { x: s.x, y: s.y };
      }),
    [from, to],
  );
  const count = await attr(p, 'rows'),
    order = await attr(p, 'order'),
    touch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    cd = touch ? await p.context().newCDPSession(p) : null;
  const finger = (type, v) =>
    cd.send('Input.dispatchTouchEvent', { type, touchPoints: v ? [v] : [] });
  try {
    const [a, m, z] = view;
    if (cd) await finger('touchStart', a);
    else {
      await p.mouse.move(a.x, a.y);
      await p.mouse.down();
    }
    if (cd) await finger('touchMove', m);
    else await p.mouse.move(m.x, m.y);
    await afterPaint(board);
    const tip = board.locator('[data-swing-tip="' + slot + '"]');
    assert.ok(
      Math.abs(+(await tip.getAttribute('data-x')) - (from + to) / 2) < 0.15,
    );
    assert.ok(Math.abs(+(await tip.getAttribute('data-y')) - 236) < 0.15);
    const middle = +(await board
      .locator('[data-swing-tip="1"]')
      .getAttribute('data-x'));
    assert.equal(Math.sign(middle), Math.sign(from));
    assert.ok(Math.abs(middle) > 5 && Math.abs(middle) < 108);
    assert.equal(await attr(p, 'rows'), count);
    if (cd) {
      await finger('touchMove', z);
      await finger(result === 'cancel' ? 'touchCancel' : 'touchEnd');
    } else {
      await p.mouse.move(z.x, z.y);
      await p.mouse.up();
    }
  } finally {
    if (cd) await cd.detach();
  }
  assert.equal(+(await attr(p, 'rows')), +count + (result === 'land' ? 1 : 0));
  if (result !== 'land') assert.equal(await attr(p, 'order'), order);
}
async function start(p) {
  await p
    .locator(root + '[data-swing-phase=work][data-guest=mouse][data-rows="0"]')
    .waitFor();
  assert.equal(await attr(p, 'order'), 'coral,river,gold');
  await p.locator('[data-swing-cue=left]').waitFor();
}
async function wrong(p, f) {
  if (f !== keyboardPress) {
    if (await p.evaluate(() => navigator.maxTouchPoints > 0))
      await drag(p, 'right', 'cancel');
    await drag(p, 'left', 'short');
    assert.equal(await attr(p, 'note'), 'short');
    await f(p.locator('[data-swing-grip="1"]'));
    assert.equal(await attr(p, 'note'), 'middle');
  }
  await call(p, f, 'left');
  const first = await painted(p.locator(work + ' [data-swing-rope]'));
  await call(p, f, 'left');
  assert.equal(await attr(p, 'loose'), 'true');
  assert.equal(await attr(p, 'order'), first.start);
  assert.ok(await p.locator(item('keep')).isDisabled());
  await call(p, f, 'undo');
  assert.deepEqual(
    await painted(p.locator(work + ' [data-swing-rope]')),
    first,
  );
  await call(p, f, 'undo');
}
async function build(p, f, g, side, count) {
  await call(p, f, g);
  await call(p, f, 'pattern');
  const initial = (await attr(p, 'order')).split(',');
  let order = initial.slice();
  for (let i = 0; i < count; i++) {
    const ix = side === 'left' ? 0 : 2;
    const before = order.slice();
    [order[ix], order[1]] = [order[1], order[ix]];
    if (f === keyboardPress) await call(p, f, side);
    else await drag(p, side);
    assert.equal(await attr(p, 'order'), order.join(','));
    const last = p.locator(work + ' [data-swing-row]').last();
    assert.deepEqual(
      await last
        .locator('[data-swing-band]')
        .evaluateAll((ns) =>
          ns.map((n) => [n.dataset.role, n.dataset.swingBand]),
        ),
      [
        ['outside', before[2 - ix]],
        ['under', before[1]],
        ['over', before[ix]],
      ],
    );
    const seam = await last.locator('[data-swing-path]').evaluateAll((ns) =>
      ns.slice(1).map((n) => {
        const p = n.getPointAtLength(n.getTotalLength() / 2);
        return [p.x, p.y];
      }),
    );
    assert.ok(
      Math.hypot(seam[0][0] - seam[1][0], seam[0][1] - seam[1][1]) < 0.05,
    );
    assert.equal(await p.locator(item('keep')).isEnabled(), i >= 3);
    side = side === 'left' ? 'right' : 'left';
  }
  const pic = await painted(p.locator(work + ' [data-swing-rope]'));
  await call(p, f, 'keep');
  return pic;
}
async function first(p, f) {
  const lang = await p.locator(root).evaluate((n) => n.closest('[lang]')?.lang),
    g = lang === 'de-DE' ? 'robin' : 'mouse';
  const other = g === 'mouse' ? 'robin' : 'mouse';
  await call(p, f, other);
  await call(p, f, 'right');
  await call(p, f, 'right');
  const waiting = await painted(p.locator(work + ' [data-swing-rope]'));
  const pic = await build(p, f, g, g === 'robin' ? 'right' : 'left', 4);
  earned.set(p, { g, pic });
  assert.equal(await attr(p, 'kept'), g);
  assert.equal(await attr(p, 'note'), 'loose');
  assert.deepEqual(
    await painted(p.locator(work + ' [data-swing-rope]')),
    waiting,
  );
  assert.ok(
    await p.locator(item('undo')).evaluate((n) => document.activeElement === n),
  );
  await call(p, f, 'undo');
  await call(p, f, 'undo');
}
async function finish(p, f) {
  const a = earned.get(p),
    other = a.g === 'mouse' ? 'robin' : 'mouse',
    b = await build(p, f, other, a.g === 'robin' ? 'left' : 'right', 6);
  await call(p, f, 'garden');
  assert.equal(await attr(p, 'kept'), [a.g, other].join(','));
  for (const [g, pic] of [
    [a.g, a.pic],
    [other, b],
  ]) {
    const rig = p.locator('[data-swing-rig="' + g + '"]'),
      buddy = p.locator(
        '[data-swing-rig="' + (g === 'mouse' ? 'robin' : 'mouse') + '"]',
      );
    assert.deepEqual(await painted(rig.locator('[data-swing-rope]')), pic);
    if (f === keyboardPress) await call(p, f, 'watch-' + g);
    else await f(rig.locator('[data-swing-ride]'));
    const still = await buddy.getAttribute('transform');
    await call(p, f, 'step');
    assert.ok(+(await rig.getAttribute('data-phase')) > 0);
    assert.notEqual(await rig.getAttribute('transform'), 'rotate(0)');
    assert.equal(await buddy.getAttribute('transform'), still);
    assert.deepEqual(await painted(rig.locator('[data-swing-rope]')), pic);
  }
}
export const ribbonSwing = {
  root,
  home: item('home'),
  replay: item('replay'),
  start,
  wrong,
  first,
  finish,
  keyboardPress,
};
