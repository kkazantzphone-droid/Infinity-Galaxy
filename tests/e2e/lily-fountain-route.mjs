import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-lily-fountain]',
  field = '[data-fountain-field]',
  action = (id) => '[data-fountain-action="' + id + '"]',
  result = (p) => p.locator(root).getAttribute('data-fountain-result'),
  charge = async (p) =>
    Number(await p.locator(root).getAttribute('data-fountain-charge'));
const near = (a, b, t = 0.07) =>
  assert.ok(Math.abs(a - b) < t, a + ' should be within ' + t + ' of ' + b);
const click = (p, press, id) => press(p.locator(action(id)));
async function paint(p) {
  await p
    .locator(field)
    .evaluate(
      () =>
        new Promise((r) =>
          window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
        ),
    );
}
async function drag(p, kind, to, inspect, cancel = false) {
  const svg = p.locator(field),
    q = kind === 'pump' ? '[data-fountain-handle]' : '[data-fountain-nozzle]';
  await svg.scrollIntoViewIfNeeded();
  const pts = await p.locator(q).evaluate((el, end) => {
    const a = { x: el.cx.baseVal.value, y: el.cy.baseVal.value },
      m = el.closest('[data-fountain-field]').getScreenCTM();
    return [0, 0.5, 1].map((f) => {
      const s = new window.DOMPoint(
        a.x + (end.x - a.x) * f,
        a.y + (end.y - a.y) * f,
      ).matrixTransform(m);
      return { x: s.x, y: s.y };
    });
  }, to);
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    cdp = touch ? await p.context().newCDPSession(p) : null;
  const finger = (type, pt) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: pt ? [{ ...pt, radiusX: 2, radiusY: 2 }] : [],
    });
  try {
    if (cdp) await finger('touchStart', pts[0]);
    else {
      await p.mouse.move(pts[0].x, pts[0].y);
      await p.mouse.down();
    }
    for (const pt of pts.slice(1)) {
      if (cdp) await finger('touchMove', pt);
      else await p.mouse.move(pt.x, pt.y);
      await paint(p);
    }
    if (inspect) await inspect();
    if (cdp) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (cdp) await cdp.detach();
  }
}
async function pump(p, press, whole) {
  if (press === keyboardPress) {
    if (whole === false) {
      await p.locator(field).focus();
      await p.keyboard.press('ArrowLeft');
      await p.keyboard.press('ArrowLeft');
    } else await click(p, press, 'squeeze');
  } else
    await drag(p, 'pump', { x: whole ? 118 : 147, y: 340 }, async () =>
      assert.equal(
        await p.locator('[data-fountain-outlet]').getAttribute('data-open'),
        'yes',
      ),
    );
}
async function refill(p, press) {
  if (press === keyboardPress) await click(p, press, 'refill');
  else
    await drag(p, 'pump', { x: 176, y: 340 }, async () =>
      assert.equal(
        await p.locator('[data-fountain-inlet]').getAttribute('data-open'),
        'yes',
      ),
    );
}
async function direction(p, press, angle) {
  const current = Number(
    await p.locator(root).getAttribute('data-fountain-angle'),
  );
  if (press === keyboardPress) {
    for (let i = 0; i < Math.ceil(Math.abs(angle - current) / 8); i++)
      await click(p, press, angle > current ? 'raise' : 'lower');
  } else {
    const t = (angle * Math.PI) / 180;
    await drag(p, 'angle', {
      x: 220 + 34 * Math.cos(t),
      y: 259 - 34 * Math.sin(t),
    });
  }
}
async function flow(p, press) {
  if (press === keyboardPress) await click(p, press, 'open');
  else
    await press(
      p.locator('[data-fountain-grip="tap"] rect[fill="transparent"]'),
    );
  assert.equal(await result(p), 'running');
  if (
    await p.evaluate(
      () =>
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
    )
  )
    for (let i = 0; i < 12 && (await result(p)) === 'running'; i++)
      await click(p, press, 'step');
  await p.waitForFunction(
    () =>
      document
        .querySelector('[data-fountain-result]')
        ?.getAttribute('data-fountain-result') !== 'running',
  );
}
const order = (p) => p.locator(root).getAttribute('data-fountain-order');
async function profile(p, f) {
  const node = p.locator('[data-fountain-earned="' + f + '"]');
  const d = await node.evaluate((n) =>
    Object.fromEntries(
      ['angle', 'charge', 'speed', 'landing'].map((k) => [
        k,
        Number(n.getAttribute('data-' + k)),
      ]),
    ),
  );
  near(d.speed, Math.sqrt(23000 * d.charge), 1e-5);
  const ang = (d.angle * Math.PI) / 180,
    vx = d.speed * Math.cos(ang),
    vy = d.speed * Math.sin(ang),
    start = 259 - 34 * Math.sin(ang),
    duration = (vy + Math.sqrt(vy * vy + 392 * (264 - start))) / 196;
  near(d.landing, 220 + 34 * Math.cos(ang) + vx * duration, 1e-5);
  assert.ok(Math.abs(d.landing - (f === 'lily' ? 503 : 385)) <= 20);
  return d;
}
export const fountain = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator('[data-fountain-phase="pond"]').waitFor();
    await p.locator('[data-fountain-cue="squeeze"]').waitFor();
    near(await charge(p), 0);
    assert.equal(await order(p), '');
  },
  async wrong(p, press) {
    await click(p, press, 'open');
    assert.equal(await result(p), 'dry');
    if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
      await drag(p, 'pump', { x: 147, y: 340 }, null, true);
      near(await charge(p), 0);
    }
    if (press !== keyboardPress) {
      await direction(p, press, 43);
      near(
        Number(await p.locator(root).getAttribute('data-fountain-angle')),
        43,
        0.65,
      );
      await direction(p, press, 38);
    }
    await pump(p, press, false);
    near(await charge(p), 0.5, 0.045);
    if (press === keyboardPress) {
      await click(p, press, 'open');
      await click(p, press, 'close');
      assert.equal(await p.locator(action('step')).count(), 0);
      near(await charge(p), 0.5, 0.001);
      assert.equal(await order(p), '');
      await click(p, press, 'open');
      await click(p, press, 'step');
      await click(p, press, 'close');
      for (let i = 0; i < 12 && (await result(p)) === 'running'; i++)
        await click(p, press, 'step');
      near(await charge(p), 0.46, 0.001);
    } else await flow(p, press);
    assert.equal(await result(p), 'miss');
    assert.equal(await order(p), '');
    await click(p, press, 'vent');
    if (press === keyboardPress) {
      await p.locator(field).focus();
      await p.keyboard.press('ArrowRight');
      await p.keyboard.press('ArrowRight');
    } else await refill(p, press);
    near(await charge(p), 0);
  },
  async first(p, press) {
    const far =
      press === keyboardPress ||
      (await p
        .locator(root)
        .evaluate((n) => n.closest('[lang]')?.lang === 'el-GR'));
    await pump(p, press, true);
    if (far) {
      await refill(p, press);
      near(await charge(p), 1, 0.03);
      await pump(p, press, true);
    }
    await flow(p, press);
    assert.equal(await order(p), far ? 'lily' : 'buttercup');
    await profile(p, far ? 'lily' : 'buttercup');
  },
  async finish(p, press) {
    const first = await order(p);
    const other = first === 'lily' ? 'buttercup' : 'lily';
    await click(p, press, 'vent');
    await refill(p, press);
    await pump(p, press, true);
    await refill(p, press);
    await pump(p, press, true);
    await direction(p, press, other === 'buttercup' ? 70 : 46);
    await flow(p, press);
    assert.equal(await order(p), first + ',' + other);
    const a = await profile(p, first),
      b = await profile(p, other);
    assert.notEqual(a.angle, b.angle);
    await click(p, press, 'garden');
    await p.locator('[data-fountain-phase="garden"]').waitFor();
    assert.deepEqual(await profile(p, first), a);
    assert.deepEqual(await profile(p, other), b);
    const paths = await p
      .locator('[data-fountain-kept-path]')
      .evaluateAll((ns) => ns.map((n) => n.getAttribute('d')));
    assert.equal(paths.length, 2);
    assert.notEqual(paths[0], paths[1]);
    for (const [i, f] of [first, other].entries()) {
      await click(p, press, f);
      await p.locator('[data-fountain-performance="' + f + '"]').waitFor();
      if (
        await p.evaluate(
          () =>
            window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
            !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
        )
      )
        for (
          let j = 0;
          j < 12 && (await p.locator(action('step')).count());
          j++
        )
          await click(p, press, 'step');
      await p
        .locator('[data-fountain-performance] [data-fountain-splash]')
        .waitFor();
      assert.equal(
        await p
          .locator('[data-fountain-performance] [data-fountain-path]')
          .getAttribute('d'),
        paths[i],
      );
    }
  },
};
