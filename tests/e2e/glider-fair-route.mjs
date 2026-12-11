import assert from 'node:assert/strict';
const root = '[data-glider-fair]';
const button = (name) => 'button[data-glider-action="' + name + '"]';
const attr = (p, key) => p.locator(root).getAttribute('data-glider-' + key);
const ready = (p, id) =>
  p.locator(root + '[data-glider-phase="' + id + '"]').waitFor();
const click = (p, press, name) => press(p.locator(button(name)));
const shots = new WeakMap();
export async function keyboardPress(control) {
  const p = control.page(),
    limit = (await p.locator('button,select,[tabindex]').count()) + 3;
  for (
    let i = 0;
    i < limit && !(await control.evaluate((n) => document.activeElement === n));
    i++
  )
    await p.keyboard.press('Tab');
  assert.ok(await control.evaluate((n) => document.activeElement === n));
  await p.keyboard.press('Enter');
}
async function move(p, part, from, to) {
  const svg = p.locator('[data-glider-bench]');
  const points = await svg.evaluate(
    (el, { part, from, to }) =>
      Array.from({ length: 9 }, (_, i) => {
        const v = from + ((to - from) * i) / 8;
        const loc = part === 'clip' ? [236 - 42 * v, 213] : [81, 198 - 28 * v];
        const pt = new window.DOMPoint(...loc).matrixTransform(
          el.getScreenCTM(),
        );
        return { x: pt.x, y: pt.y };
      }),
    { part, from, to },
  );
  if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
    const s = await p.context().newCDPSession(p);
    try {
      await s.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [points[0]],
      });
      for (const pt of points.slice(1))
        await s.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [pt],
        });
      await s.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await s.detach();
    }
  } else {
    await p.mouse.move(points[0].x, points[0].y);
    await p.mouse.down();
    for (const pt of points.slice(1)) await p.mouse.move(pt.x, pt.y);
    await p.mouse.up();
  }
}
export async function configure(p, press, clip, tail) {
  for (const [part, wanted] of [
    ['clip', clip],
    ['tail', tail],
  ]) {
    const old = Number(await attr(p, part + '-setting'));
    if (press === keyboardPress) {
      for (let i = 0; i < Math.abs(wanted - old); i++)
        await click(
          p,
          press,
          part === 'clip'
            ? wanted > old
              ? 'aft'
              : 'nose'
            : wanted > old
              ? 'up'
              : 'down',
        );
    } else if (old !== wanted) await move(p, part, old, wanted);
    assert.equal(Number(await attr(p, part + '-setting')), wanted);
  }
}
async function route(p, press, clip, tail, gate) {
  await configure(p, press, clip, tail);
  await click(p, press, 'launch');
  await ready(p, 'flight');
  assert.equal(await attr(p, 'hit'), gate);
  const path = await p
    .locator('[data-glider-trace="' + (gate || 'miss') + '"]')
    .getAttribute('d');
  assert.ok(path.split('L').length > 50);
  return path;
}
async function reverseOrder(p) {
  const code = p.locator('[data-flight-code]');
  return (
    (await code.count()) > 0 &&
    (await code.first().textContent()) !== 'IG1-H-0-D'
  );
}
export const glider = {
  root,
  home: button('home'),
  replay: button('replay'),
  keyboardPress,
  async start(p) {
    await ready(p, 'bench');
    assert.equal(await attr(p, 'earned'), '');
    assert.equal(await attr(p, 'clip-setting'), '-2');
    await p.locator('[data-glider-cue]').waitFor();
    shots.set(p, new Map());
  },
  async wrong(p, press) {
    const dive = await route(p, press, -2, 0, '');
    assert.equal(await attr(p, 'stalled'), 'false');
    await click(p, press, 'bench');
    const stall = await route(p, press, 2, 1, '');
    assert.equal(await attr(p, 'stalled'), 'true');
    assert.notEqual(dive, stall);
    await click(p, press, 'bench');
    await ready(p, 'bench');
    assert.equal(await attr(p, 'earned'), '');
  },
  async first(p, press) {
    const reverse = await reverseOrder(p),
      gate = reverse ? 'star' : 'flower';
    const trail = await route(p, press, -1, reverse ? 1 : 0, gate);
    shots.get(p).set(gate, trail);
    assert.equal(await attr(p, 'earned'), gate);
    await click(p, press, 'bench');
  },
  async finish(p, press) {
    const reverse = await reverseOrder(p),
      gate = reverse ? 'flower' : 'star';
    const trail = await route(
      p,
      press,
      reverse ? 1 : 0,
      reverse ? -1 : 0,
      gate,
    );
    shots.get(p).set(gate, trail);
    assert.equal(
      await attr(p, 'earned'),
      reverse ? 'star,flower' : 'flower,star',
    );
    await click(p, press, 'show');
    await ready(p, 'show');
    for (const [id, path] of shots.get(p)) {
      assert.equal(
        await p.locator('[data-glider-trace="' + id + '"]').getAttribute('d'),
        path,
      );
      await press(p.locator('button[data-glider-film="' + id + '"]'));
      assert.equal(
        await p
          .locator('button[data-glider-film="' + id + '"]')
          .getAttribute('aria-pressed'),
        'true',
      );
    }
    assert.equal(
      await p.locator('[data-glider-ring][data-earned="true"]').count(),
      2,
    );
  },
};
