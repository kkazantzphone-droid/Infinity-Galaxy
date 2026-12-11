import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-diver-root]',
  field = '[data-diver-field]',
  button = (id) => '[data-diver-action="' + id + '"]',
  well = (id) => '[data-diver-well="' + id + '"]';
const val = (p, id) => p.locator(root).getAttribute('data-' + id),
  tap = (p, f, id) => f(p.locator(button(id)));
const earned = new WeakMap();
const near = (a, b, tol = 0.001) =>
  assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b);
const reduced = (p) =>
  p.evaluate(
    () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
  );
async function seen(p, k = 'work') {
  return p.locator(well(k)).evaluate((g) => {
    const air = g.querySelector('[data-diver-air]'),
      water = g.querySelector('[data-diver-water]'),
      charm = g.querySelector('[data-diver-charm]'),
      pilot = g.querySelector('[data-diver-body]');
    return {
      id: g.dataset.id,
      y: +g.dataset.y,
      v: +g.dataset.v,
      s: +g.dataset.s,
      t: +g.dataset.time,
      mark: g.dataset.mark,
      loaded: g.dataset.loaded === 'true',
      i: +g.dataset.frame,
      n: +g.dataset.count,
      air: +air.getAttribute('height'),
      wet: +water.getAttribute('y'),
      water: +water.getAttribute('height'),
      charm: charm.getAttribute('transform'),
      pilot: pilot.getAttribute('transform'),
      ink: pilot.querySelector('svg').getAttribute('viewBox'),
      shell: charm.querySelector('svg').getAttribute('viewBox'),
    };
  });
}
function geometry(a) {
  const v =
    (a.id === 'crab' ? 52 : 65) / (1 + 1.05 * a.s + 0.0004 * (a.y - 145));
  near(a.air * 2, v);
  near(a.wet, -61 + v / 2);
  near(a.wet + a.water, -20);
  assert.equal(a.pilot, 'translate(0 ' + a.y + ')');
  assert.equal(
    a.charm,
    'translate(0 ' + (a.loaded ? a.y : a.id === 'crab' ? 225 : 289) + ')',
  );
}
async function drag(p, side, target, cancel = false) {
  const before = await seen(p),
    a = before.s,
    x = (s) => (side === 'left' ? 182 + 38 * s : 518 - 38 * s);
  const el = p.locator(field);
  await el.scrollIntoViewIfNeeded();
  const pts = await el.evaluate(
    (e, [xa, xb]) =>
      Array.from({ length: 9 }, (_, i) => {
        const pp = new window.DOMPoint(
          xa + 3 + ((xb - xa) * i) / 8,
          205 + 7,
        ).matrixTransform(e.getScreenCTM());
        return { x: pp.x, y: pp.y };
      }),
    [x(a), x(target)],
  );
  const cd = (await p.evaluate(() => navigator.maxTouchPoints > 0))
    ? await p.context().newCDPSession(p)
    : null;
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
      if (i === 4) {
        await el.evaluate(
          () =>
            new Promise((r) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(r),
              ),
            ),
        );
        const midway = await seen(p);
        near(midway.s, (a + target) / 2, 0.009);
        geometry(midway);
      }
    }
    if (cd) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (cd) await cd.detach();
  }
  if (cancel) assert.deepEqual(await seen(p), before);
  else near((await seen(p)).s, target, 0.009);
}
async function until(p, f, mark) {
  for (let i = 0; i < 32 && (await val(p, 'mark')) !== mark; i++)
    await tap(p, f, 'step');
  assert.equal(await val(p, 'mark'), mark);
}
async function wrong(p, f) {
  await tap(p, f, 'keep');
  assert.equal(await val(p, 'order'), '');
  await tap(p, f, 'squeeze');
  await tap(p, f, 'step');
  const weak = await seen(p);
  near(weak.y, 145);
  near(weak.s, 0.25);
  geometry(weak);
  if (
    f !== keyboardPress &&
    (await p.evaluate(() => navigator.maxTouchPoints > 0))
  )
    await drag(p, 'right', 0.92, true);
  await tap(p, f, 'squeeze');
  await tap(p, f, 'step');
  const sinking = await seen(p);
  assert.ok(sinking.y > 145 && sinking.y < 225 && sinking.v > 0);
  await tap(p, f, 'open');
  await until(p, f, 'surface');
  const floated = await seen(p);
  assert.ok(!floated.loaded);
  near(floated.y, 145);
}
async function collect(p, f, id, second) {
  await tap(p, f, id);
  if (f === keyboardPress) {
    for (let i = 0; i < (second ? 4 : 3); i++) await tap(p, f, 'squeeze');
  } else await drag(p, second ? 'right' : 'left', second ? 0.94 : 0.79);
  if (await reduced(p)) await until(p, f, 'catch');
  else await p.locator(root + '[data-mark="catch"]').waitFor();
  const caught = await seen(p);
  geometry(caught);
  assert.ok(caught.loaded && caught.v > 0);
  near(caught.y, id === 'crab' ? 225 : 289);
  if (second) {
    await until(p, f, 'bottom');
    const floor = await seen(p);
    near(floor.y, 325);
    near(floor.v, 0);
    assert.ok(floor.loaded);
  }
  await tap(p, f, 'open');
  await until(p, f, 'home');
  const home = await seen(p);
  geometry(home);
  assert.ok(home.loaded && home.n > 60);
  near(home.y, 145);
  assert.equal(home.v, 0);
  if (f === keyboardPress)
    assert.equal(
      await p.evaluate(() => document.activeElement?.dataset.diverAction),
      'keep',
    );
  const list = earned.get(p) ?? [];
  list.push({ caught, home });
  earned.set(p, list);
  await tap(p, f, 'keep');
}
async function first(p, f) {
  earned.set(p, []);
  const lang = await p.locator(root).evaluate((n) => n.closest('[lang]')?.lang);
  await collect(p, f, lang === 'en-GB' ? 'turtle' : 'crab', false);
}
async function finish(p, f) {
  const id = await val(p, 'active');
  await collect(p, f, id, true);
  await tap(p, f, 'museum');
  assert.equal(await val(p, 'phase'), 'museum');
  const list = earned.get(p);
  assert.equal(await val(p, 'order'), list.map((v) => v.home.id).join(','));
  for (const { home, caught } of list) {
    const k = home.id;
    assert.deepEqual(await seen(p, k), home);
    const stamp = p.locator('[data-diver-mount="' + k + '"] button'),
      box = await stamp.boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44);
    const original = await p
      .locator(well(k) + ' [data-diver-trace]')
      .getAttribute('d');
    if (f === keyboardPress) await tap(p, f, 'watch-' + k);
    else await f(stamp);
    if (await reduced(p)) {
      for (let j = 0; j < 90 && (await seen(p, k)).mark !== 'catch'; j++)
        await tap(p, f, 'watch-' + k);
      assert.deepEqual(await seen(p, k), { ...caught, n: home.n });
      for (let j = 0; j < 90 && (await seen(p, k)).mark !== 'home'; j++)
        await tap(p, f, 'watch-' + k);
    } else {
      await p.waitForFunction(
        ([s, max]) => +document.querySelector(s).dataset.frame < max,
        [well(k), home.i],
      );
      await p.waitForFunction(
        ([s, max]) => +document.querySelector(s).dataset.frame === max,
        [well(k), home.i],
        { timeout: 30000 },
      );
    }
    assert.deepEqual(await seen(p, k), home);
    assert.equal(
      await p.locator(well(k) + ' [data-diver-trace]').getAttribute('d'),
      original,
    );
  }
}
export const bottleDive = {
  root,
  home: button('home'),
  replay: button('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root).waitFor();
    await p.locator('[data-diver-cue]').waitFor();
    const a = await seen(p);
    geometry(a);
    near(a.y, 145);
    near(a.s, 0);
    assert.equal(await val(p, 'order'), '');
    for (const s of ['left', 'right']) {
      const b = await p.locator('[data-diver-grip="' + s + '"]').boundingBox();
      assert.ok(b.width >= 44 && b.height >= 44);
    }
  },
  wrong,
  first,
  finish,
};
