import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-roller-root]',
  field = '[data-roller-field]',
  action = (s) => '[data-roller-action="' + s + '"]',
  board = (s) => '[data-roller-board="' + s + '"]',
  saved = new WeakMap();
const press = (p, f, id) => f(p.locator(action(id)));
const settle = (p) => p.locator(root + '[data-busy="false"]').waitFor();
const near = (x, y, n = 0.025) =>
  assert.ok(Math.abs(x - y) <= n, x + ' vs ' + y);
async function capture(p, k, scope = '') {
  const el = p.locator((scope ? scope + ' ' : '') + board(k)).first();
  return el.evaluate((g) => {
    const machine = g.querySelector('[data-roller-machine]');
    return {
      pose: [
        machine.dataset.x,
        machine.dataset.y,
        machine.dataset.heading,
        machine.dataset.phase,
      ].map(Number),
      rims: [...g.querySelectorAll('[data-roller-rim]')].map((r) => [
        Number(r.dataset.radius),
        r.dataset.ink,
      ]),
      paths: [...g.querySelectorAll('[data-roller-track]')].map((n) => [
        n.dataset.rollerTrack,
        n.getAttribute('d'),
        n.getAttribute('stroke'),
      ]),
      stamps: [...g.querySelectorAll('[data-roller-stamp]')].map((n) => [
        n.dataset.rollerStamp,
        n.dataset.tooth,
        n.dataset.ink,
        n.getAttribute('transform'),
        n.innerHTML,
        n.getAttribute('fill'),
      ]),
    };
  });
}
async function drag(p, k, ds, cancel = false) {
  const area = p.locator(field);
  await area.scrollIntoViewIfNeeded();
  const {
      pose: [x, y, h],
      rims: [[l], [r]],
    } = await capture(p, k),
    curvature = (l - r) / ((Math.hypot(52, l - r) * (l + r)) / 2);
  const pts = await area.evaluate(
    (e, { x, y, h, curvature, ds }) =>
      Array.from({ length: 11 }, (_, i) => {
        const s = (ds * i) / 10,
          turn = s * curvature,
          chord = turn ? (s * Math.sin(turn / 2)) / (turn / 2) : s,
          angle = h + turn;
        const cx = x + chord * Math.cos(h + turn / 2),
          cy = y + chord * Math.sin(h + turn / 2),
          pt = new window.DOMPoint(
            cx + 4 * Math.cos(angle) - 9 * Math.sin(angle),
            cy + 4 * Math.sin(angle) + 9 * Math.cos(angle),
          ).matrixTransform(e.getScreenCTM());
        return { x: pt.x, y: pt.y, cx, cy };
      }),
    { x, y, h, curvature, ds },
  );
  const cdp = (await p.evaluate(() => navigator.maxTouchPoints > 0))
    ? await p.context().newCDPSession(p)
    : null;
  const finger = (type, pt) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: pt ? [{ x: pt.x, y: pt.y }] : [],
    });
  try {
    if (cdp) await finger('touchStart', pts[0]);
    else {
      await p.mouse.move(pts[0].x, pts[0].y);
      await p.mouse.down();
    }
    for (let i = 1; i < pts.length; i++) {
      if (cdp) await finger('touchMove', pts[i]);
      else await p.mouse.move(pts[i].x, pts[i].y);
      if (i === 5 || i === 10) {
        await area.evaluate(
          () =>
            new Promise((res) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(res),
              ),
            ),
        );
        const live = await capture(p, k);
        near(live.pose[0], pts[i].cx, 0.2);
        near(live.pose[1], pts[i].cy, 0.2);
      }
    }
    if (cdp) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    await cdp?.detach();
  }
}
async function nudge(p, f, id) {
  await press(p, f, id);
  await settle(p);
}
async function wrong(p, f, observe) {
  const original = await capture(p, 'sun');
  await press(p, f, 'small');
  if (f === keyboardPress) {
    await p.locator(field).focus();
    await p.keyboard.press('ArrowRight');
    await settle(p);
  } else {
    if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
      const before = await capture(p, 'sun');
      await drag(p, 'sun', 57, true);
      assert.deepEqual(await capture(p, 'sun'), before);
    }
    await drag(p, 'sun', 66);
  }
  const q = await capture(p, 'sun');
  assert.ok(q.pose[0] > original.pose[0] + 15 && q.pose[2] < 0);
  assert.ok(q.stamps.length >= 2);
  assert.equal(await p.locator(action('keep')).isEnabled(), false);
  await observe?.('unequal-rims-turning-away');
  await press(p, f, 'undo');
  await press(p, f, 'undo');
  assert.deepEqual(await capture(p, 'sun'), original);
}
async function earn(p, f, first, observe) {
  const harbour = await atStoryHarbour(p),
    garden = first === harbour ? 'sun' : 'bell';
  await press(p, f, garden);
  if (!harbour) {
    if (garden === 'bell') await press(p, f, 'flip');
    else {
      await press(p, f, 'left');
      await press(p, f, 'small');
      await press(p, f, 'right');
      await press(p, f, 'large');
      for (let n = 0; n < 2; n++) await nudge(p, f, 'forward');
      await press(p, f, 'flip');
      for (let n = 0; n < 2; n++) await nudge(p, f, 'forward');
      await press(p, f, 'medium');
      await press(p, f, 'left');
      await press(p, f, 'medium');
    }
    await press(p, f, 'right');
    await press(p, f, 'ink');
  }
  if (f !== keyboardPress) await drag(p, garden, garden === 'sun' ? 119 : 100);
  for (let i = 0; i < 14 && !(await p.locator(action('keep')).isEnabled()); i++)
    await nudge(p, f, 'forward');
  assert.ok(await p.locator(action('keep')).isEnabled());
  if (!harbour && garden === 'sun') await press(p, f, 'ink');
  const print = await capture(p, garden);
  assert.ok(
    print.stamps.length >= 12 && print.paths.some((x) => x[1].length > 100),
  );
  if (garden === 'sun') {
    if (harbour) near(print.pose[1], 218);
    else assert.ok(print.pose[1] > 190 && print.pose[1] < 216);
    near(print.pose[2], 0);
  } else assert.ok(harbour ? print.pose[1] < 146 : print.pose[1] > 288);
  const ref = [...(saved.get(p) ?? []), [garden, print]];
  saved.set(p, ref);
  await observe?.(garden + '-real-print');
  await press(p, f, 'keep');
}
export const paintedRollers = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p
      .locator(root + '[data-roller-phase="work"][data-garden="sun"]')
      .waitFor();
    await p.locator('[data-roller-cue]').waitFor();
    assert.equal(await p.locator(root).getAttribute('data-kept'), '');
    saved.set(p, []);
    const s = await capture(p, 'sun');
    assert.deepEqual(s.pose, [176, 218, 0, 0]);
    assert.deepEqual(s.rims, [
      [17, 'leaf'],
      [17, 'dots'],
    ]);
  },
  wrong,
  first: (p, f, observe) => earn(p, f, true, observe),
  async finish(p, f, observe) {
    await earn(p, f, false, observe);
    await press(p, f, 'gallery');
    await p.locator(root + '[data-roller-phase="gallery"]').waitFor();
    for (const [k, s] of saved.get(p)) {
      assert.deepEqual(await capture(p, k), s);
      for (const side of ['left', 'right']) {
        const latest = s.stamps.findLast((stamp) => stamp[0] === side);
        const swatch = p.locator(
          '[data-roller-picture="' +
            k +
            '"] [data-roller-swatch="' +
            side +
            '"]',
        );
        assert.equal(await swatch.getAttribute('fill'), latest[5]);
      }
    }
    await observe?.('two-garden-postcards');
    for (const [k, s] of saved.get(p)) {
      await press(p, f, 'watch-' + k);
      await press(p, f, 'step');
      assert.notDeepEqual((await capture(p, k)).pose, s.pose);
      await press(p, f, 'zoom');
      for (
        let i = 0;
        i < 11 && (await p.locator(action('step')).isEnabled());
        i++
      )
        await press(p, f, 'step');
      assert.deepEqual(await capture(p, k, '[data-roller-zoom]'), s);
      await press(p, f, 'both');
    }
  },
};
