import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-pebble-root]',
  field = '[data-pebble-field]',
  action = (id) => '[data-pebble-action="' + id + '"]',
  saved = new WeakMap();
const press = (p, f, id) => f(p.locator(action(id)));
const settle = (p) => p.locator(root + '[data-busy="false"]').waitFor();
const board = (bed, scope = '') =>
  (scope ? scope + ' ' : '') + '[data-pebble-board="' + bed + '"]';
async function hill(p, bed, scope = '') {
  return p
    .locator(board(bed, scope))
    .first()
    .evaluate((n) => ({
      surface: n.querySelector('[data-pebble-surface]').getAttribute('d'),
      pebbles: [...n.querySelectorAll('[data-pebble-grain]')].map((g) => [
        g.dataset.pebbleGrain,
        g.dataset.kind,
        g.dataset.column,
        g.dataset.level,
        g.getAttribute('transform'),
        g.innerHTML,
      ]),
      x: Number(n.querySelector('[data-pebble-ibex]').dataset.x),
      toes: [...n.querySelectorAll('[data-pebble-hoof]')].map((g) => [
        Number(g.dataset.ground),
        Number(g.getAttribute('cy')) + Number(g.getAttribute('ry')),
      ]),
    }));
}
async function walk(p, f) {
  await press(p, f, 'walk');
  await p.locator(root + '[data-phase="walk"]').waitFor();
  // One deliberate manual step takes over the running preview clock.
  for (let i = 0; i < 9 && (await p.locator(action('step')).count()); i++)
    await press(p, f, 'step');
  await p.locator(root + '[data-phase="work"]').waitFor();
}
async function tip(p, degrees, cancel = false) {
  const stage = p.locator(field);
  await stage.scrollIntoViewIfNeeded();
  const pts = await stage.evaluate((svg, deg) => {
    const cup = svg.querySelector('[data-pebble-scoop]'),
      x = Number(cup.dataset.x),
      y = Number(cup.dataset.y);
    return Array.from({ length: 7 }, (_, i) => {
      const a = (((deg * i) / 6) * Math.PI) / 180;
      const pt = new window.DOMPoint(
        x - 104 * Math.cos(a) + 14 * Math.sin(a),
        y - 104 * Math.sin(a) - 14 * Math.cos(a),
      ).matrixTransform(svg.getScreenCTM());
      return { x: pt.x, y: pt.y };
    });
  }, degrees);
  await drag(p, pts, cancel, async () => {
    const a = Number(
      await p.locator('[data-pebble-scoop]').getAttribute('data-angle'),
    );
    assert.ok(Math.abs(a - degrees) < 0.4);
    const count = await p.locator('[data-pebble-grain]').count();
    assert.ok(count >= 15 && count <= 18);
  });
}
async function drag(p, pts, cancel, check) {
  const stage = p.locator(field);
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    cdp = touch ? await p.context().newCDPSession(p) : null;
  const finger = (type, pt) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] });
  try {
    if (touch) await finger('touchStart', pts[0]);
    else {
      await p.mouse.move(pts[0].x, pts[0].y);
      await p.mouse.down();
    }
    for (const pt of pts.slice(1)) {
      if (touch) await finger('touchMove', pt);
      else await p.mouse.move(pt.x, pt.y);
    }
    await stage.evaluate(
      () =>
        new Promise((r) =>
          window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
        ),
    );
    await check();
    if (touch) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    await cdp?.detach();
  }
}
async function scoopAtSurface(p) {
  const svg = p.locator(field);
  await svg.scrollIntoViewIfNeeded();
  const { points, ground } = await svg.evaluate((scene) => {
    const scoop = scene.querySelector('[data-pebble-scoop]'),
      x = Number(scoop.dataset.x),
      y = Number(scoop.dataset.y);
    const surface = scene.querySelector('[data-pebble-surface]');
    let lo = 0,
      hi = surface.getTotalLength();
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (surface.getPointAtLength(mid).x < x) lo = mid;
      else hi = mid;
    }
    const ground = surface.getPointAtLength((lo + hi) / 2).y;
    const points = Array.from({ length: 7 }, (_, i) => {
      const a = new window.DOMPoint(
        x - 26,
        y + 2 + ((ground - y + 3) * i) / 6,
      ).matrixTransform(scene.getScreenCTM());
      return { x: a.x, y: a.y };
    });
    return { points, ground };
  });
  await drag(p, points, false, async () => {
    const lip = Number(
      await p.locator('[data-pebble-scoop]').getAttribute('data-y'),
    );
    assert.ok(Math.abs(lip - ground) < 0.12);
    assert.equal(await p.locator('[data-pebble-cargo]').count(), 0);
  });
}
async function pours(p, f) {
  await press(p, f, 'pour');
  await settle(p);
}
async function earn(p, f, first, observe) {
  const harbour = await atStoryHarbour(p),
    bed = first === harbour ? 'bell' : 'star';
  await press(p, f, bed);
  if (!harbour) {
    await press(p, f, 'slate');
    await pours(p, f);
    const before = await hill(p, bed);
    if (f === keyboardPress) await press(p, f, 'dig');
    else await scoopAtSurface(p);
    await settle(p);
    assert.equal(await p.locator('[data-pebble-cargo]').count(), 24);
    for (let i = 0; i < 2; i++) await press(p, f, 'left');
    await pours(p, f);
    const after = await hill(p, bed);
    assert.deepEqual(
      after.pebbles.map((e) => e[0]).sort(),
      before.pebbles.map((e) => e[0]).sort(),
    );
    assert.notDeepEqual(after.surface, before.surface);
    for (let i = 0; i < 2; i++) await press(p, f, 'right');
    await press(p, f, 'amber');
  }
  await pours(p, f);
  if (bed === 'bell' || !harbour) await pours(p, f);
  await walk(p, f);
  assert.equal(await p.locator(root).getAttribute('data-success'), 'true');
  const terrain = await hill(p, bed);
  assert.ok(terrain.pebbles.length >= 48);
  assert.equal(terrain.x, bed === 'bell' ? 448 : 484);
  assert.ok(
    terrain.toes.every(([ground, sole]) => Math.abs(ground - sole) < 0.0001),
  );
  saved.set(p, [...(saved.get(p) ?? []), [bed, terrain]]);
  await observe?.(bed + '-at-the-flower');
  await press(p, f, 'keep');
}
export const pebblePaths = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-phase="work"][data-bed="bell"]').waitFor();
    await p.locator('[data-pebble-cue]').waitFor();
    assert.equal(await p.locator('[data-pebble-cargo]').count(), 48);
    saved.set(p, []);
  },
  async wrong(p, f, observe) {
    const before = await hill(p, 'bell');
    if (f === keyboardPress) {
      await p.locator(field).focus();
      await p.keyboard.press('ArrowDown');
      await settle(p);
      await press(p, f, 'undo');
    } else {
      if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
        await tip(p, 30, true);
        assert.equal(await p.locator('[data-pebble-grain]').count(), 0);
      }
      await tip(p, 30);
      await settle(p);
      await press(p, f, 'undo');
    }
    assert.deepEqual(await hill(p, 'bell'), before);
    await walk(p, f);
    assert.equal(await p.locator(root).getAttribute('data-success'), 'false');
    await p.locator('[data-pebble-stop]').waitFor();
    assert.equal(await p.locator(action('keep')).isEnabled(), false);
    await observe?.('ibex-steps-back');
  },
  first: (p, f, o) => earn(p, f, true, o),
  async finish(p, f, o) {
    await earn(p, f, false, o);
    await press(p, f, 'fair');
    await p.locator(root + '[data-phase="fair"]').waitFor();
    const kept = saved.get(p);
    assert.equal(kept.length, 2);
    assert.equal(
      await p.locator(root).getAttribute('data-kept'),
      kept.map((x) => x[0]).join(','),
    );
    for (const [bed, terrain] of kept) {
      assert.deepEqual(await hill(p, bed), terrain);
      await press(p, f, 'watch-' + bed);
      await press(p, f, 'step');
      assert.ok((await hill(p, bed)).x < terrain.x);
      await press(p, f, 'zoom');
      for (
        let i = 0;
        i < 10 && (await p.locator(action('step')).isEnabled());
        i++
      )
        await press(p, f, 'step');
      assert.deepEqual(await hill(p, bed, '[data-pebble-zoom]'), terrain);
      await press(p, f, 'both');
    }
    await o?.('both-original-alpine-paths');
  },
};
