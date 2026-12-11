import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-whisker-root]',
  field = '[data-whisker-field]',
  action = (id) => '[data-whisker-action="' + id + '"]',
  call = (p, f, id) => f(p.locator(action(id))),
  active = (p) => p.locator(field + ' [data-whisker-map]').first(),
  earned = new WeakMap();
const near = (x, y, t = 0.15) =>
  assert.ok(Math.abs(x - y) < t, x + ' versus ' + y);
async function view(d) {
  return d.evaluate((n) => ({
    trail: n.querySelector('[data-whisker-trail]').getAttribute('points'),
    marks: Array.from(n.querySelectorAll('[data-whisker-mark]'), (q) => [
      q.dataset.whiskerMark,
      q.dataset.bin,
      q.getAttribute('points'),
    ]),
    pose: n.querySelector('[data-whisker-shrew]').getAttribute('transform'),
    fibre: Array.from(n.querySelectorAll('[data-whisker-fibre]'), (s) =>
      s.getAttribute('points'),
    ),
    frame: +n.dataset.frame,
  }));
}
async function location(p) {
  return active(p)
    .locator('[data-whisker-shrew]')
    .evaluate((n) => ({
      x: +n.dataset.x,
      y: +n.dataset.y,
      sweep: +n.dataset.sweep,
    }));
}
async function drag(p, dx, dy, cancel = false, held) {
  const stage = p.locator(field);
  await stage.scrollIntoViewIfNeeded();
  const s = await location(p);
  const pts = await stage.evaluate(
    (n, [x, y, dx, dy]) =>
      [0, 0.5, 1].map((f) => {
        const a = new window.DOMPoint(
          x + 6 + dx * f,
          y - 4 + dy * f,
        ).matrixTransform(n.getScreenCTM());
        return { x: a.x, y: a.y };
      }),
    [s.x, s.y, dx, dy],
  );
  const cd = (await p.evaluate(() => navigator.maxTouchPoints > 0))
    ? await p.context().newCDPSession(p)
    : null;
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
    if (held) {
      await stage.evaluate(
        () =>
          new Promise((r) =>
            window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
          ),
      );
      await held();
    }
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
  await p.locator(root + '[data-whisker-phase=work][data-lamp=sun]').waitFor();
  const s = await location(p);
  near(s.x, 175);
  near(s.y, 206);
  assert.equal(await active(p).locator('[data-whisker-line]').count(), 6);
  assert.equal(await active(p).locator('[data-whisker-contact]').count(), 0);
  await p.locator('[data-whisker-cue]').waitFor();
}
async function wrong(p, f) {
  const d = active(p),
    initial = await view(d);
  if (
    f !== keyboardPress &&
    (await p.evaluate(() => navigator.maxTouchPoints > 0))
  ) {
    await drag(p, 32, 0, true, async () => near((await location(p)).x, 191));
    assert.deepEqual(await view(d), initial);
  }
  if (f === keyboardPress) {
    for (let i = 0; i < 3; i++) await call(p, f, 'right');
  } else
    await drag(p, 88, 0, false, async () => near((await location(p)).x, 219));
  near((await location(p)).x, 222);
  assert.equal(await p.locator(root).getAttribute('data-note'), 'bump');
  const count = await d.locator('[data-whisker-contact="0"]').count();
  assert.ok(count > 0);
  assert.equal(await d.locator('[data-whisker-mark="1"]').count(), 0);
  assert.ok(await p.locator(action('keep')).isDisabled());
  await call(p, f, 'feel');
  assert.equal((await location(p)).sweep, -22);
  await call(p, f, 'undo');
  if (f === keyboardPress) {
    for (let i = 0; i < 3; i++) await call(p, f, 'undo');
  } else await call(p, f, 'undo');
  assert.deepEqual(await view(d), initial);
}
async function travel(p, f, x, y) {
  if (f === keyboardPress) {
    const id = x ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up';
    for (let i = 0; i < Math.max(Math.abs(x), Math.abs(y)); i++)
      await call(p, f, id);
  } else await drag(p, 22 * x, 22 * y);
}
async function build(p, f, k, s) {
  await call(p, f, k);
  for (const [x, y] of [
    [3, 0],
    [0, s * 6],
    [5, 0],
    [0, -s * 6],
    [2, 0],
    [0, s * 6],
    [7, 0],
    [0, k === 'sun' ? (s === -1 ? 5 : -7) : s === -1 ? 7 : -5],
  ])
    await travel(p, f, x, y);
  const d = active(p);
  assert.ok(await p.locator(action('keep')).isEnabled());
  for (const i of [0, 1])
    assert.ok((await d.locator('[data-whisker-mark="' + i + '"]').count()) > 1);
  const original = await view(d);
  assert.ok(original.frame > 120);
  await call(p, f, 'keep');
  return original;
}
async function first(p, f) {
  const lang = await p.locator(root).evaluate((n) => n.closest('[lang]')?.lang),
    k = lang === 'de-DE' ? 'bell' : 'sun',
    s = k === 'sun' ? -1 : 1;
  const pic = await build(p, f, k, s);
  earned.set(p, { k, pic, s });
  assert.equal(await p.locator(root).getAttribute('data-kept'), k);
}
async function finish(p, f) {
  const a = earned.get(p),
    other = a.k === 'sun' ? 'bell' : 'sun',
    b = await build(p, f, other, -a.s);
  await call(p, f, 'garden');
  assert.equal(
    await p.locator(root).getAttribute('data-kept'),
    a.k + ',' + other,
  );
  await call(p, f, 'zoom');
  assert.deepEqual(
    await view(p.locator('[data-whisker-zoom] [data-whisker-map]')),
    a.pic,
  );
  await call(p, f, 'both');
  for (const [k, pic] of [
    [a.k, a.pic],
    [other, b],
  ]) {
    const pane = p.locator('[data-whisker-picture="' + k + '"]');
    assert.deepEqual(await view(pane.locator('[data-whisker-map]')), pic);
    if (f === keyboardPress) await call(p, f, 'watch-' + k);
    else await f(pane.locator('[data-whisker-view]'));
    await call(p, f, 'step');
    const live = await view(pane.locator('[data-whisker-map]'));
    assert.ok(live.frame > 0 && live.frame < pic.frame);
    assert.ok(pic.trail.startsWith(live.trail));
    assert.ok(live.marks.length < pic.marks.length);
    await call(p, f, 'zoom');
    assert.deepEqual(
      await view(p.locator('[data-whisker-zoom] [data-whisker-map]')),
      live,
    );
    for (
      let z = 0;
      z < 12 && (await p.locator(action('step')).isEnabled());
      z++
    )
      await call(p, f, 'step');
    assert.deepEqual(
      await view(p.locator('[data-whisker-zoom] [data-whisker-map]')),
      pic,
    );
    await call(p, f, 'both');
  }
}
export const whiskerTunnel = {
  root,
  home: action('home'),
  replay: action('replay'),
  start,
  wrong,
  first,
  finish,
  keyboardPress,
};
