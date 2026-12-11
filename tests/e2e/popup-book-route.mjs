import assert from 'node:assert/strict';
const root = '[data-popup-book]';
const action = (p, id) => p.locator('button[data-pop-action="' + id + '"]');
const pageButton = (p, id) => p.locator('button[data-pop-page="' + id + '"]');
const rig = (p, id) => p.locator('[data-pop-rig="' + id + '"]');
const phase = (p, id) =>
  p.locator(root + '[data-pop-phase="' + id + '"]').waitFor();
async function keyboardPress(b) {
  const p = b.page(),
    n = await p.locator('button,select,[tabindex]').count();
  for (let i = 0; i < n + 3; i++) {
    if (await b.evaluate((el) => el === el.ownerDocument.activeElement)) {
      await p.keyboard.press('Enter');
      return;
    }
    await p.keyboard.press('Tab');
  }
  assert.fail('Tab did not reach ' + b);
}
async function ptr(p, from, to) {
  const points = Array.from({ length: 10 }, (_, i) => ({
    x: from.x + ((to.x - from.x) * i) / 9,
    y: from.y + ((to.y - from.y) * i) / 9,
  }));
  if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
    const c = await p.context().newCDPSession(p);
    try {
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [points[0]],
      });
      for (const xy of points.slice(1))
        await c.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [xy],
        });
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await c.detach();
    }
  } else {
    await p.mouse.move(from.x, from.y);
    await p.mouse.down();
    for (const xy of points.slice(1)) await p.mouse.move(xy.x, xy.y);
    await p.mouse.up();
  }
}
const screen = (loc) =>
  loc.evaluate((el) => {
    const m = el.getScreenCTM();
    return { x: m.e, y: m.f };
  });
export async function linkage(p, id) {
  return rig(p, id).evaluate((r) => {
    const relative = (el) =>
      r.getScreenCTM().inverse().multiply(el.getScreenCTM());
    const point = (key, id) => {
      const el = r.querySelector('[data-pop-' + key + '="' + id + '"]');
      if (!el) return null;
      const t = relative(el);
      return [t.e, t.f];
    };
    const rod = r.querySelector('[data-pop-rod="fixed"]'),
      limb = r.querySelector('[data-pop-limb]');
    const transform = limb ? relative(limb) : null,
      handle = r.querySelector('[data-pop-handle]');
    const ht = handle ? relative(handle) : null;
    return {
      slider: r.dataset.popSlider,
      arm: r.dataset.popArm,
      travel: Number(r.dataset.popTravel),
      angle: Number(r.dataset.popAngle),
      kept: r.dataset.popKept === 'true',
      start: point('slider-pin', r.dataset.popSlider),
      joint: point('arm-pin', r.dataset.popArm),
      rod: rod
        ? [
            rod.x1.baseVal.value,
            rod.y1.baseVal.value,
            rod.x2.baseVal.value,
            rod.y2.baseVal.value,
          ]
        : null,
      limbRotation: transform
        ? (Math.atan2(transform.b, transform.a) * 180) / Math.PI
        : null,
      handle: ht ? [ht.e, ht.f] : null,
    };
  });
}
export function rodLength(snapshot) {
  const [x, y, a, b] = snapshot.rod;
  const endError = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const first = [x, y],
    second = [a, b];
  assert.ok(
    Math.min(
      endError(first, snapshot.start) + endError(second, snapshot.joint),
      endError(second, snapshot.start) + endError(first, snapshot.joint),
    ) < 0.2,
  );
  return Math.hypot(a - x, b - y);
}
export async function connect(p, press, page, slider, arm, fromLoose = false) {
  if (press === keyboardPress) {
    await press(p.locator('button[data-pop-slider="' + slider + '"]'));
    await press(p.locator('button[data-pop-arm="' + arm + '"]'));
  } else {
    const host = rig(p, page);
    await host.scrollIntoViewIfNeeded();
    const a = await screen(
      host.locator('[data-pop-slider-pin="' + slider + '"]'),
    );
    const b = await screen(host.locator('[data-pop-arm-pin="' + arm + '"]'));
    if (fromLoose) {
      for (const pin of page === 'bird' ? [a, b] : [b, a]) {
        const free = await host
          .locator('[data-pop-rod="loose"]')
          .evaluate((line) => {
            const point = new window.DOMPoint(
              line.x2.baseVal.value,
              line.y2.baseVal.value,
            ).matrixTransform(line.getScreenCTM());
            return { x: point.x, y: point.y };
          });
        await ptr(p, free, pin);
      }
    } else await ptr(p, a, b);
  }
  const s = await linkage(p, page);
  assert.equal(s.slider, slider);
  assert.equal(s.arm, arm);
  assert.ok(rodLength(s) > 0);
  return s;
}
export async function moveHandle(p, id, dx) {
  const host = rig(p, id);
  await host.scrollIntoViewIfNeeded();
  const [from, to] = await host.evaluate((r, dx) => {
    const handle = r.querySelector('[data-pop-handle]'),
      h = handle.getScreenCTM(),
      m = r.getScreenCTM();
    return [
      { x: h.e, y: h.f },
      { x: h.e + dx * m.a, y: h.f + dx * m.b },
    ];
  }, dx);
  await ptr(p, from, to);
  return linkage(p, id);
}
async function arrangement(p) {
  const code = p.locator('[data-flight-code]');
  return (await code.count()) &&
    (await code.first().textContent()) !== 'IG1-H-0-D'
    ? [
        ['bear', 'sun', 'far'],
        ['bird', 'sun', 'middle'],
      ]
    : [
        ['bird', 'moon', 'far'],
        ['bear', 'moon', 'near'],
      ];
}
async function choose(p, press, id) {
  if ((await p.locator(root).getAttribute('data-pop-page')) !== id)
    await press(pageButton(p, id));
}
async function build(p, press, [id, slider, arm]) {
  await choose(p, press, id);
  const before = await connect(p, press, id, slider, arm, true);
  await press(action(p, 'pull'));
  await p.locator('[data-pop-rig="' + id + '"][data-pop-travel="1"]').waitFor();
  const after = await linkage(p, id);
  assert.ok(Math.abs(rodLength(after) - rodLength(before)) < 0.2);
  assert.ok(Math.abs(after.limbRotation - before.limbRotation) > 30);
  await press(action(p, 'keep'));
}
export const popup = {
  root,
  home: 'button[data-pop-action="home"]',
  replay: 'button[data-pop-action="replay"]',
  keyboardPress,
  async start(p) {
    await phase(p, 'build');
    const s = await linkage(p, 'bird');
    assert.equal(s.rod, null);
    assert.equal(s.kept, false);
  },
  async wrong(p, press) {
    const [[id]] = await arrangement(p);
    await choose(p, press, id);
    const atHome = await connect(
      p,
      press,
      id,
      id === 'bird' ? 'moon' : 'sun',
      'near',
    );
    await press(action(p, 'pull'));
    await p
      .locator('[data-pop-rig="' + id + '"][data-pop-travel="1"]')
      .waitFor();
    const atEnd = await linkage(p, id);
    assert.ok(Math.abs(rodLength(atEnd) - rodLength(atHome)) < 0.2);
    assert.ok(Math.abs(atEnd.limbRotation - atHome.limbRotation) < 10);
    if (
      (await action(p, 'keep').count()) &&
      (await action(p, 'keep').isEnabled())
    )
      await press(action(p, 'keep'));
    assert.equal((await linkage(p, id)).kept, false);
    await press(action(p, 'return'));
    await p
      .locator('[data-pop-rig="' + id + '"][data-pop-travel="0"]')
      .waitFor();
    await press(action(p, 'remove'));
    assert.equal((await linkage(p, id)).rod, null);
  },
  async first(p, press) {
    const [first] = await arrangement(p);
    await build(p, press, first);
  },
  async finish(p, press) {
    const plans = await arrangement(p);
    await build(p, press, plans[1]);
    await phase(p, 'ready');
    await press(action(p, 'open'));
    await phase(p, 'show');
    for (const [id, slider, arm] of plans) {
      const initial = await linkage(p, id);
      assert.ok(initial.kept);
      assert.equal(initial.slider, slider);
      assert.equal(initial.arm, arm);
      const other = id === 'bear' ? 'bird' : 'bear',
        prior = await linkage(p, other);
      await choose(p, press, id);
      await press(action(p, 'pull'));
      await p
        .locator('[data-pop-rig="' + id + '"][data-pop-travel="1"]')
        .waitFor();
      const full = await linkage(p, id);
      assert.ok(Math.abs(full.limbRotation - initial.limbRotation) > 30);
      assert.ok(Math.abs(rodLength(initial) - rodLength(full)) < 0.2);
      assert.equal((await linkage(p, other)).travel, prior.travel);
    }
  },
};
