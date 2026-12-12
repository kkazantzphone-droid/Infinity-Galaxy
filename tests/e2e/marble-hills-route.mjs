import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-hill-root]',
  stage = '[data-hill-field]',
  action = (id) => '[data-hill-action="' + id + '"]',
  film = '[data-hill-film]';
const call = (p, f, id) => f(p.locator(action(id))),
  phase = (p) => p.locator(root).getAttribute('data-hill-phase'),
  stats = (p) =>
    p
      .locator('[data-hill-sample]')
      .evaluate((n) =>
        Object.fromEntries(Object.entries(n.dataset).map(([k, v]) => [k, +v])),
      ),
  earnings = new WeakMap();
const near = (x, y, t = 0.002) =>
  assert.ok(Math.abs(x - y) < t, x + ' versus ' + y);
const profile = (p, bed) =>
  p.locator(stage + ' [data-hill-profile="' + bed + '"]').first();
async function heights(p, bed) {
  return (await profile(p, bed).getAttribute('data-heights'))
    .split(',')
    .map(Number);
}
async function captured(g) {
  return g.evaluate((n) => ({
    heights: n.dataset.heights,
    rail: n.querySelector('[data-hill-track]').getAttribute('d'),
    trail: n.querySelector('[data-hill-trail]').getAttribute('d'),
    stone: n.querySelector('[data-hill-ball]').getAttribute('transform'),
    art: n.querySelector('[data-hill-ball] svg').getAttribute('viewBox'),
  }));
}
async function slide(p, bed, post, to, cancel = false) {
  const before = await heights(p, bed),
    field = p.locator(stage);
  await field.scrollIntoViewIfNeeded();
  const pts = await field.evaluate(
    (n, [x, y, to]) =>
      [y, to].map((v) => {
        const c = new window.DOMPoint(x + 7, v + 29).matrixTransform(
          n.getScreenCTM(),
        );
        return { x: c.x, y: c.y };
      }),
    [[177, 300, 423][post], before[post], to],
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    cd = touch ? await p.context().newCDPSession(p) : null;
  const finger = (type, at) =>
    cd.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
  try {
    const [a, b] = pts;
    if (cd) await finger('touchStart', a);
    else {
      await p.mouse.move(a.x, a.y);
      await p.mouse.down();
    }
    for (let i = 1; i <= 4; i++) {
      const at = { x: a.x, y: a.y + ((b.y - a.y) * i) / 4 };
      if (cd) await finger('touchMove', at);
      else await p.mouse.move(at.x, at.y);
      if (i === 2) {
        await field.evaluate(
          () =>
            new Promise((r) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(r),
              ),
            ),
        );
        near((await heights(p, bed))[post], (before[post] + to) / 2, 0.1);
      }
    }
    if (cd) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (cd) await cd.detach();
  }
  const after = await heights(p, bed);
  before.forEach((v, i) => near(after[i], i === post && !cancel ? to : v, 0.1));
}
async function start(p) {
  await p.locator(root + '[data-hill-phase=build][data-bed=tulip]').waitFor();
  assert.deepEqual(await heights(p, 'tulip'), [252, 88, 218]);
}
async function advance(p, f, bed) {
  await call(p, f, 'step');
  const a = await stats(p),
    g = profile(p, bed);
  const sphere = await g.locator('[data-hill-ball]').evaluate((n) => ({
    x: +n.dataset.cx,
    y: +n.dataset.cy,
    angle: +n.dataset.angle,
  }));
  near(Math.hypot(sphere.x - a.x, sphere.y - a.floor), 10);
  near(sphere.angle, ((a.distance / 10) * 180) / Math.PI);
  return a;
}
async function wrong(p, f) {
  if (
    f !== keyboardPress &&
    (await p.evaluate(() => navigator.maxTouchPoints > 0))
  )
    await slide(p, 'tulip', 1, 180, true);
  await call(p, f, 'roll');
  const turn = +(await p.locator(root).getAttribute('data-turn'));
  assert.ok(turn > 2);
  let peak, back;
  for (let i = 0; i < 32 && (await phase(p)) === 'run'; i++) {
    const s = await advance(p, f, 'tulip'),
      frame = +(await p.locator(root).getAttribute('data-frame'));
    if (frame === turn) peak = s;
    if (peak && s.speed < 0) back = s;
  }
  assert.equal(await phase(p), 'return');
  assert.equal(peak?.speed, 0);
  assert.ok(peak.x > 177 && peak.x < 300);
  assert.ok(back.x < peak.x);
  const end = await stats(p);
  assert.ok(end.x < 177);
  near(end.speed, 0);
  const trace = (await captured(profile(p, 'tulip'))).trail;
  await call(p, f, 'rewind');
  assert.deepEqual(await heights(p, 'tulip'), [252, 88, 218]);
  assert.equal(await p.locator('[data-hill-ghost]').getAttribute('d'), trace);
}
async function build(p, f, bed, alternate) {
  await call(p, f, bed);
  if (f === keyboardPress) {
    await call(p, f, 'p1');
    for (let i = 0; i < (alternate ? 7 : 6); i++) await call(p, f, 'lower');
    await call(p, f, 'p0');
    await call(p, f, alternate ? 'raise' : 'lower');
  } else {
    await slide(
      p,
      bed,
      1,
      bed === 'tulip' ? (alternate ? 211 : 195) : alternate ? 222 : 204,
    );
    await slide(p, bed, alternate ? 0 : 2, alternate ? 231 : 246);
  }
  if (f === keyboardPress) await call(p, f, 'roll');
  else await f(p.locator('[data-hill-launch]'));
  for (let i = 0; i < 40 && (await phase(p)) === 'run'; i++)
    await advance(p, f, bed);
  assert.equal(await phase(p), 'cup');
  const last = await stats(p);
  near(last.x, 554);
  near(last.cy, bed === 'tulip' ? 224 : 244);
  const pic = await captured(profile(p, bed));
  await call(p, f, 'keep');
  return pic;
}
async function first(p, f) {
  const lang = await p.locator(root).evaluate((n) => n.closest('[lang]')?.lang),
    bed = lang === 'de-DE' ? 'bell' : 'tulip';
  const pic = await build(p, f, bed, false);
  earnings.set(p, { bed, pic });
  assert.equal(await phase(p), 'build');
}
async function finish(p, f) {
  const a = earnings.get(p),
    bed = a.bed === 'tulip' ? 'bell' : 'tulip',
    b = await build(p, f, bed, true);
  await call(p, f, 'fair');
  assert.equal(
    await p.locator(root).getAttribute('data-order'),
    a.bed + ',' + bed,
  );
  for (const [name, original] of [
    [a.bed, a.pic],
    [bed, b],
  ]) {
    const pane = p.locator('[data-hill-picture="' + name + '"]');
    assert.deepEqual(
      await captured(pane.locator('[data-hill-profile]')),
      original,
    );
    if (f === keyboardPress) await call(p, f, 'watch-' + name);
    else await f(pane.locator('[data-hill-panel-target]'));
    await call(p, f, 'step');
    assert.ok(+(await p.locator(root).getAttribute('data-frame')) > 0);
    await call(p, f, 'zoom');
    assert.equal(
      await p.locator('[data-hill-zoom] [data-hill-track]').getAttribute('d'),
      original.rail,
    );
    await p.locator(film).press('End');
    assert.deepEqual(
      await captured(p.locator('[data-hill-zoom] [data-hill-profile]')),
      original,
    );
    await call(p, f, 'both');
  }
}
export const marbleHills = {
  root,
  home: action('home'),
  replay: action('replay'),
  start,
  wrong,
  first,
  finish,
  keyboardPress,
};
