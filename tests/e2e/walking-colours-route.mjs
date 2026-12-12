import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-walk-root]',
  field = '[data-walk-field]',
  action = (n) => '[data-walk-action="' + n + '"]',
  strip = (id) => '[data-walk-strip="' + id + '"]';
const hit = (p, f, n) => f(p.locator(action(n))),
  val = (p, k) => p.locator(root).getAttribute('data-' + k),
  near = (a, b, tol = 0.08) => assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b);
const earned = new WeakMap();
async function point(p, pts, held, cancel = false) {
  const svg = p.locator(field);
  await svg.scrollIntoViewIfNeeded();
  const screen = await svg.evaluate(
    (e, points) =>
      points.map((v) => {
        const a = new window.DOMPoint(v.x, v.y).matrixTransform(
          e.getScreenCTM(),
        );
        return { x: a.x, y: a.y };
      }),
    pts,
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    cdp = touch ? await p.context().newCDPSession(p) : null;
  const finger = (type, pt) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: pt ? [{ ...pt, radiusX: 2, radiusY: 2 }] : [],
    });
  try {
    if (cdp) await finger('touchStart', screen[0]);
    else {
      await p.mouse.move(screen[0].x, screen[0].y);
      await p.mouse.down();
    }
    for (const pt of screen.slice(1)) {
      if (cdp) await finger('touchMove', pt);
      else await p.mouse.move(pt.x, pt.y, { steps: 3 });
    }
    if (held) {
      await svg.evaluate(
        () =>
          new Promise((r) =>
            window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
          ),
      );
      await held();
    }
    if (cdp) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (cdp) await cdp.detach();
  }
}
async function clip(p, to, cancel = false) {
  const stage = p.locator(field);
  await stage.scrollIntoViewIfNeeded();
  const waterY = () =>
    stage.evaluate(
      (e) => new window.DOMPoint(355, 272).matrixTransform(e.getScreenCTM()).y,
    );
  const oldWater = await waterY();
  const y = Number(await val(p, 'bottom'));
  const pts = Array.from({ length: 7 }, (_, i) => ({
    x: 355,
    y: y - 175 + ((to - y) * i) / 6,
  }));
  await point(
    p,
    pts,
    async () => {
      near(Number(await val(p, 'bottom')), to, 1);
      near(await waterY(), oldWater, 0.15);
    },
    cancel,
  );
}
async function paint(p, id = 'work') {
  return p.locator(strip(id)).evaluate((g) => ({
    ink: g.dataset.ink,
    front: Number(g.dataset.front),
    share: Number(g.dataset.share),
    spot: Number(g.dataset.spotH),
    x: Number(g.dataset.spotX),
    bands: [...g.querySelectorAll('[data-walk-band]')].map((e) => ({
      type: e.dataset.walkBand,
      mass: Number(e.dataset.share),
      rf: Number(e.dataset.rf),
      cx: e.cx.baseVal.value,
      cy: e.cy.baseVal.value,
      rx: e.rx.baseVal.value,
      ry: e.ry.baseVal.value,
      ink: e.getAttribute('fill'),
    })),
    edge: g.querySelector('[data-walk-front]')?.getAttribute('d'),
  }));
}
async function wrong(p, f) {
  if (f === keyboardPress) {
    await hit(p, f, 'stamp');
    await hit(p, f, 'dip');
    await hit(p, f, 'deeper');
    await hit(p, f, 'deeper');
  } else {
    await point(p, [{ x: 537, y: 63 }]);
    assert.equal(await val(p, 'phase'), 'ink');
    await point(p, [{ x: 344, y: 194 }]);
    near((await paint(p)).spot, 32, 1);
    if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
      await clip(p, 244, true);
      near(Number(await val(p, 'bottom')), 226);
    }
    await clip(p, 308);
  }
  assert.equal(await val(p, 'phase'), 'washed');
  assert.equal((await paint(p)).bands.length, 0);
  assert.equal(await p.locator('[data-walk-wash]').count(), 1);
  await hit(p, f, 'fresh');
  assert.equal(await val(p, 'phase'), 'ink');
  assert.equal(Number(await val(p, 'front')), 0);
}
async function make(p, f, name, index) {
  await hit(p, f, name);
  const share = index === 0 ? 0.34 : 0.67,
    h = index === 0 ? 36 : 54,
    x = index === 0 ? -12 : 14;
  if (f === keyboardPress) {
    for (let i = 0; i < 2; i++) await hit(p, f, index === 0 ? 'less' : 'more');
    await hit(p, f, index === 0 ? 'lower' : 'higher');
    await hit(p, f, 'stamp');
  } else {
    const to = 208 + ((share - 0.2) / 0.6) * 264;
    await point(
      p,
      [
        { x: 340, y: 354 },
        { x: (340 + to) / 2, y: 354 },
        { x: to, y: 354 },
      ],
      async () => near(Number(await val(p, 'share')), share, 0.007),
    );
    await point(p, [{ x: 355 + x, y: 226 - h }]);
  }
  const raw = await paint(p);
  near(
    raw.share,
    f === keyboardPress ? (index === 0 ? 0.3 : 0.7) : share,
    0.01,
  );
  near(raw.spot, f === keyboardPress ? (index === 0 ? 30 : 46) : h, 1);
  near(raw.x, f === keyboardPress ? 0 : x, 1);
  if (f === keyboardPress) {
    await hit(p, f, 'dip');
    assert.ok(
      await p
        .locator(action('step'))
        .evaluate((e) => e === document.activeElement),
    );
  } else await clip(p, index === 0 ? 282 : 287);
  assert.equal(await val(p, 'phase'), 'wick');
  const target = raw.spot + (index === 0 ? 47 : 69);
  for (let i = 0; i < 12 && Number(await val(p, 'front')) < target; i++) {
    await hit(p, f, 'step');
  }
  if (f === keyboardPress) {
    await hit(p, f, 'lift');
    assert.ok(
      await p
        .locator(action('keep'))
        .evaluate((e) => e === document.activeElement),
    );
  } else await clip(p, 226);
  assert.equal(await val(p, 'phase'), 'paused');
  const dry = await paint(p);
  assert.ok(dry.front >= target);
  assert.equal(dry.bands.length, 2);
  for (const band of dry.bands) {
    near(-band.cy, dry.spot + band.rf * (dry.front - dry.spot));
    near(band.cx, dry.x);
  }
  const [slow, fast] = dry.bands;
  assert.ok(-fast.cy > -slow.cy);
  near((fast.rx * fast.ry) / (slow.rx * slow.ry), dry.share / (1 - dry.share));
  assert.notEqual(slow.ink, fast.ink);
  await p.waitForTimeout(70);
  assert.deepEqual(await paint(p), dry);
  const ours = earned.get(p) ?? {};
  ours[name] = dry;
  earned.set(p, ours);
  await hit(p, f, 'keep');
}
async function first(p, f) {
  const lang = await p.locator(root).evaluate((n) => n.closest('[lang]')?.lang);
  const which = lang === 'en-GB' ? 'leaf' : 'berry';
  await make(p, f, which, 0);
  assert.equal(await val(p, 'order'), which);
}
async function finish(p, f) {
  const a = await val(p, 'order'),
    b = a === 'leaf' ? 'berry' : 'leaf';
  await make(p, f, b, 1);
  assert.equal(await val(p, 'phase'), 'ready');
  await hit(p, f, 'gate');
  assert.equal(await val(p, 'phase'), 'gate');
  for (const k of [a, b]) assert.deepEqual(await paint(p, k), earned.get(p)[k]);
  await hit(p, f, 'watch-' + a);
  if (
    await p.evaluate(
      () =>
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
    )
  ) {
    assert.ok((await paint(p, a)).front < earned.get(p)[a].front);
    for (let n = 0; n < 3; n++) await hit(p, f, 'watch-' + a);
  } else
    await p.waitForFunction(
      ([selector, front]) =>
        Math.abs(
          Number(document.querySelector(selector)?.getAttribute('data-front')) -
            front,
        ) < 0.001,
      [strip(a), earned.get(p)[a].front],
    );
  assert.deepEqual(await paint(p, a), earned.get(p)[a]);
  assert.deepEqual(await paint(p, b), earned.get(p)[b]);
}
export const colours = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root).waitFor();
    assert.equal(await val(p, 'phase'), 'ink');
    assert.equal(await val(p, 'order'), '');
    await p.locator('[data-walk-cue=stamp]').waitFor();
  },
  wrong,
  first,
  finish,
};
