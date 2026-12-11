import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-bead-root]',
  field = '[data-bead-field]';
const selector = (id) => '[data-bead-action="' + id + '"]',
  act = (p, f, id) => f(p.locator(selector(id)));
const val = (p, id) => p.locator(root).getAttribute('data-' + id);
const turns = async (p) => Number(await val(p, 'turns'));
const near = (a, b, tol = 0.001) =>
  assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b);
const earned = new WeakMap();
async function painted(p, id) {
  return p.locator('[data-bead-wrap="' + id + '"]').evaluate((g) => ({
    colour: g.dataset.colour,
    turns: +g.dataset.turns,
    length: +g.dataset.length,
    shape: g.dataset.shape,
    flip: g.dataset.flip,
    edge: g.dataset.edge,
    patches: [...g.querySelectorAll('[data-bead-patch]')].map((n) => [
      +n.dataset.from,
      +n.dataset.to,
      +n.dataset.layer,
      ...[...n.children].map((c) => [
        c.getAttribute('d'),
        c.getAttribute('fill'),
      ]),
    ]),
  }));
}
async function check(p, t) {
  const n = Math.floor(t),
    s = 2 * Math.PI * (12 * n + 2 * n * n + (t - n) * (12 + 4 * (n + 0.5)));
  near(await turns(p), t);
  const paintedLength = +(await p
    .locator('[data-bead-wrap=work]')
    .getAttribute('data-length'));
  near(paintedLength, s, 0.05);
  near(
    +(await val(p, 'stock')) + paintedLength,
    2 * Math.PI * (12 * 6 + 2 * 36),
  );
}
async function crank(p, amount, cancel = false) {
  const t = await turns(p),
    svg = p.locator(field);
  await svg.scrollIntoViewIfNeeded();
  const pts = await svg.evaluate(
    (e, [t, delta]) =>
      Array.from({ length: 13 }, (_, i) => {
        const a = 2 * Math.PI * (t + (delta * i) / 12),
          pt = new window.DOMPoint(
            500 + 46 * Math.cos(a),
            150 + 46 * Math.sin(a),
          ).matrixTransform(e.getScreenCTM());
        return { x: pt.x, y: pt.y };
      }),
    [t, amount],
  );
  const hasTouch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    cd = hasTouch ? await p.context().newCDPSession(p) : null;
  const finger = (type, at) =>
    cd.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
  try {
    if (cd) await finger('touchStart', pts[0]);
    else {
      await p.mouse.move(pts[0].x, pts[0].y);
      await p.mouse.down();
    }
    for (let i = 1; i < pts.length; i++) {
      if (cd) await finger('touchMove', pts[i]);
      else await p.mouse.move(pts[i].x, pts[i].y);
      if (i === 6) {
        await svg.evaluate(
          () =>
            new Promise((r) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(r),
              ),
            ),
        );
        near(await turns(p), t + amount / 2, 0.006);
      }
    }
    if (cd) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (cd) await cd.detach();
  }
  near(await turns(p), cancel ? t : t + amount, 0.006);
}
async function wrong(p, f) {
  await act(p, f, 'keep');
  assert.equal(await val(p, 'order'), '');
  await check(p, 0);
  if (
    f !== keyboardPress &&
    (await p.evaluate(() => navigator.maxTouchPoints > 0))
  )
    await crank(p, 0.42, true);
  await act(p, f, 'wind');
  await check(p, 1);
  const before = await painted(p, 'work');
  await act(p, f, 'wind');
  if (f !== keyboardPress) await crank(p, -0.5);
  else await act(p, f, 'unwind');
  await act(p, f, 'unwind');
  near(await turns(p), 1, 0.006);
  const actual = await painted(p, 'work');
  near(actual.length, before.length, 0.006);
  await act(p, f, 'unwind');
  await act(p, f, 'unwind');
  await check(p, 0);
  assert.ok(await p.locator(selector('unwind')).isDisabled());
  if (f === keyboardPress)
    assert.equal(
      await p.evaluate(() => document.activeElement?.dataset.beadAction),
      'taper',
    );
}
async function first(p, f) {
  const lang = await p.locator(root).evaluate((n) => n.closest('[lang]')?.lang),
    k = lang === 'en-GB' ? 'river' : 'berry',
    other = k === 'river' ? 'berry' : 'river';
  await act(p, f, k);
  await act(p, f, 'flip');
  await act(p, f, 'ink');
  await act(p, f, 'wind');
  const draft = await painted(p, 'work');
  await act(p, f, other);
  await check(p, 0);
  await act(p, f, k);
  assert.deepEqual(await painted(p, 'work'), draft);
  await act(p, f, 'wind');
  await act(p, f, 'wind');
  if (f === keyboardPress) {
    await act(p, f, 'wind');
    await act(p, f, 'unwind');
  } else await crank(p, 0.57);
  const piece = await painted(p, 'work');
  assert.ok(piece.patches.length > 65);
  earned.set(p, [piece]);
  await act(p, f, 'keep');
  assert.equal(await val(p, 'order'), k);
  assert.deepEqual(await painted(p, 'saved-' + k), piece);
}
async function finish(p, f) {
  const k = await val(p, 'active');
  await act(p, f, 'taper');
  for (let i = 0; i < 6; i++) await act(p, f, 'wind');
  assert.ok(await p.locator(selector('wind')).isDisabled());
  if (f === keyboardPress)
    assert.equal(
      await p.evaluate(() => document.activeElement?.dataset.beadAction),
      'keep',
    );
  await check(p, 6);
  assert.equal(
    await p.locator('[data-bead-paper] [data-bead-patch]').count(),
    0,
  );
  if (f === keyboardPress) await act(p, f, 'unwind');
  else await crank(p, -0.36);
  const piece = await painted(p, 'work'),
    list = earned.get(p);
  list.push(piece);
  await act(p, f, 'keep');
  assert.equal(await val(p, 'phase'), 'ready');
  await act(p, f, 'parade');
  assert.equal(await val(p, 'phase'), 'parade');
  for (const bead of list) {
    const id = bead.colour;
    assert.deepEqual(await painted(p, id), bead);
    const button = p.locator('[data-bead-mount="' + id + '"] button');
    const box = await button.boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44);
    if (f === keyboardPress) await act(p, f, 'watch-' + id);
    else await f(button);
    assert.equal(await val(p, 'view'), id);
    assert.deepEqual(await painted(p, 'close-' + id), bead);
  }
  assert.equal(list.at(-1).colour, k);
  assert.notDeepEqual(list[0].patches, list[1].patches);
}
export const beadRoll = {
  root,
  home: selector('home'),
  replay: selector('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root).waitFor();
    await check(p, 0);
    assert.equal(await val(p, 'order'), '');
    await p.locator('[data-bead-cue]').waitFor();
  },
  wrong,
  first,
  finish,
};
