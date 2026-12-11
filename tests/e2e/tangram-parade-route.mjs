import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-tan-root]',
  field = '[data-tan-field]',
  action = (id) => '[data-tan-action="' + id + '"]',
  pick = (id) => '[data-tan-pick="' + id + '"]';
const call = (p, f, id) => f(p.locator(action(id))),
  choose = (p, f, id) => f(p.locator(pick(id)));
const tile = (p, id) => p.locator(field + ' [data-tan-tile="' + id + '"]');
const socket = (p, id) => p.locator(field + ' [data-tan-socket="' + id + '"]');
const refs = new WeakMap();
const near = (x, y) => assert.ok(Math.abs(x - y) < 0.12, x + ' versus ' + y);
async function capture(g) {
  return g.evaluate((el) => ({
    slot: el.dataset.slot,
    x: +el.dataset.x,
    y: +el.dataset.y,
    angle: +el.dataset.angle,
    flip: el.dataset.flip,
    stain: +el.dataset.stain,
    points: el.querySelector('[data-tan-piece]').getAttribute('points'),
    atlas: el.querySelector('[data-tan-art]').getAttribute('viewBox'),
  }));
}
const ids = ['a', 'b', 'medium', 'small', 'little', 'square', 'slant'];
async function goal(p, id) {
  return socket(p, id).evaluate((el) => ({
    x: +el.dataset.targetX,
    y: +el.dataset.targetY,
    angle: +el.dataset.targetAngle,
    flip: el.dataset.targetFlip,
  }));
}
async function drag(p, a, b, opts = {}) {
  const svg = p.locator(field);
  await svg.scrollIntoViewIfNeeded();
  const pts = await svg.evaluate(
    (e, ends) =>
      ends.map((t) => {
        const v = new window.DOMPoint(t.x, t.y).matrixTransform(
          e.getScreenCTM(),
        );
        return { x: v.x, y: v.y };
      }),
    [a, b],
  );
  const cd = (await p.evaluate(() => navigator.maxTouchPoints > 0))
    ? await p.context().newCDPSession(p)
    : null;
  const finger = (type, at) =>
    cd.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
  try {
    const [from, to] = pts;
    if (cd) await finger('touchStart', from);
    else {
      await p.mouse.move(from.x, from.y);
      await p.mouse.down();
    }
    for (let i = 1; i <= 5; i++) {
      const at = {
        x: from.x + ((to.x - from.x) * i) / 5,
        y: from.y + ((to.y - from.y) * i) / 5,
      };
      if (cd) await finger('touchMove', at);
      else await p.mouse.move(at.x, at.y);
    }
    await svg.evaluate(
      () =>
        new Promise((r) =>
          window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
        ),
    );
    if (opts.held) await opts.held();
    if (cd) await finger(opts.cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (cd) await cd.detach();
  }
}
function moved(v, x, y) {
  return { x: v.x + x, y: v.y + y };
}
async function handSeat(p, id, target = id) {
  const t = await capture(tile(p, id)),
    g = await goal(p, target);
  await drag(p, moved(t, 3, 2), moved(g, 3, 2), {
    held: async () => {
      const held = await capture(tile(p, id));
      near(held.x, g.x);
      near(held.y, g.y);
    },
  });
  assert.equal((await capture(tile(p, id))).slot, target);
}
async function start(p) {
  await p.locator(root + '[data-tan-phase=work][data-figure=duck]').waitFor();
  assert.equal(await p.locator(field + ' [data-tan-tile]').count(), 7);
  assert.equal(
    await p.locator(field + ' [data-tan-tile][data-slot=""]').count(),
    3,
  );
}
async function wrong(p, f) {
  await call(p, f, 'keep');
  assert.equal(await p.locator(root).getAttribute('data-note'), 'more');
  await choose(p, f, 'slant');
  const initial = await capture(tile(p, 'slant'));
  await call(p, f, 'carry');
  assert.equal(await p.locator(root).getAttribute('data-note'), 'flip');
  assert.equal((await capture(tile(p, 'slant'))).slot, '');
  await choose(p, f, 'a');
  if (
    f !== keyboardPress &&
    (await p.evaluate(() => navigator.maxTouchPoints > 0))
  ) {
    const t = await capture(tile(p, 'a'));
    await drag(p, t, moved(t, 38, 21), {
      cancel: true,
      held: async () => {
        const v = await capture(tile(p, 'a'));
        near(v.x, t.x + 38);
        near(v.y, t.y + 21);
      },
    });
    assert.deepEqual(await capture(tile(p, 'a')), t);
  }
  assert.equal(initial.flip, 'false');
}
async function build(p, f, figure, variant) {
  await call(p, f, figure);
  const keyboard = f === keyboardPress;
  for (const id of ['a', 'small', 'slant']) {
    await choose(p, f, id);
    if (id === 'a') {
      await call(p, f, 'stain');
      if (variant) await call(p, f, 'stain');
    }
    if (id === 'small') {
      if (keyboard) await call(p, f, 'turn');
      else {
        const t = await capture(tile(p, id)),
          angle = (t.angle * Math.PI) / 180,
          r = 66;
        await drag(
          p,
          moved(t, r * Math.cos(angle), r * Math.sin(angle)),
          moved(
            t,
            r * Math.cos(angle + Math.PI / 4),
            r * Math.sin(angle + Math.PI / 4),
          ),
          {
            held: async () =>
              near((await capture(tile(p, id))).angle, (t.angle + 45) % 360),
          },
        );
      }
    }
    if (id === 'slant') {
      await call(p, f, 'flip');
      assert.equal((await capture(tile(p, id))).flip, 'true');
    }
    if (keyboard) await call(p, f, 'carry');
    else await handSeat(p, id);
    assert.equal((await capture(tile(p, id))).slot, id);
  }
  if (variant) {
    await choose(p, f, 'square');
    const old = await capture(tile(p, 'square'));
    await call(p, f, 'stain');
    await call(p, f, 'undo');
    assert.deepEqual(await capture(tile(p, 'square')), old);
    await call(p, f, 'park');
    await call(p, f, 'turn');
    await call(p, f, 'turn');
    await call(p, f, 'carry');
    near((await capture(tile(p, 'square'))).angle, (old.angle + 90) % 360);
    if (keyboard) {
      for (const id of ['small', 'little']) {
        await choose(p, f, id);
        await call(p, f, 'park');
      }
      for (const [id, other] of [
        ['small', 'little'],
        ['little', 'small'],
      ]) {
        await choose(p, f, id);
        const from = await capture(tile(p, id)),
          to = await goal(p, other);
        for (
          let turns = ((to.angle - from.angle + 360) % 360) / 45;
          turns > 0;
          turns--
        )
          await call(p, f, 'turn');
        await f(socket(p, other));
        assert.equal((await capture(tile(p, id))).slot, other);
        assert.ok(
          await p
            .locator(action('stain'))
            .evaluate((n) => n === document.activeElement),
        );
      }
    }
  }
  const pieces = Object.fromEntries(
    await Promise.all(ids.map(async (id) => [id, await capture(tile(p, id))])),
  );
  await call(p, f, 'keep');
  return pieces;
}
async function first(p, f) {
  const lang = await p.locator(root).evaluate((n) => n.closest('[lang]')?.lang),
    fig = lang === 'de-DE' ? 'boat' : 'duck';
  const pieces = await build(p, f, fig, false);
  refs.set(p, { fig, pieces });
}
async function finish(p, f) {
  const first = refs.get(p),
    fig = first.fig === 'duck' ? 'boat' : 'duck';
  const second = await build(p, f, fig, true);
  await call(p, f, 'parade');
  assert.equal(
    await p.locator(root).getAttribute('data-order'),
    first.fig + ',' + fig,
  );
  for (const [figname, painting] of [
    [first.fig, first.pieces],
    [fig, second],
  ]) {
    const picture = p.locator('[data-tan-picture="' + figname + '"]');
    for (const id of ids)
      assert.deepEqual(
        await capture(picture.locator('[data-tan-tile="' + id + '"]')),
        painting[id],
      );
    if (f === keyboardPress) await call(p, f, figname);
    else if (await p.evaluate(() => navigator.maxTouchPoints > 0))
      await picture.locator(':scope > rect').tap();
    else await picture.locator(':scope > rect').click();
    for (const id of ids)
      assert.deepEqual(
        await capture(
          p.locator(
            '[data-tan-zoom="' + figname + '"] [data-tan-tile="' + id + '"]',
          ),
        ),
        painting[id],
      );
    await call(p, f, 'both');
  }
}
export const tangramParade = {
  root,
  home: action('home'),
  replay: action('replay'),
  start,
  wrong,
  first,
  finish,
  keyboardPress,
};
