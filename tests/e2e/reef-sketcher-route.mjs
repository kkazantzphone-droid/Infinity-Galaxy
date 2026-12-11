import assert from 'node:assert/strict';
const root = '[data-reef-sketcher]';
const button = (name) => 'button[data-sketch-action="' + name + '"]';
const attr = (p, key) => p.locator(root).getAttribute('data-sketch-' + key);
const ready = (p, id) =>
  p.locator(root + '[data-sketch-phase="' + id + '"]').waitFor();
const click = (p, press, key) => press(p.locator(button(key)));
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
async function values(p) {
  return { x: Number(await attr(p, 'x')), y: Number(await attr(p, 'y')) };
}
export async function turnWheel(p, press, axis, delta) {
  if (press === keyboardPress) {
    const name =
      axis === 'x' ? (delta > 0 ? 'right' : 'left') : delta > 0 ? 'down' : 'up';
    for (let i = 0; i < Math.round(Math.abs(delta) / 24); i++)
      await click(p, press, name);
    return;
  }
  const svg = p.locator('[data-sketch-machine]');
  const coords = await svg.evaluate(
    (el, { axis, delta }) => {
      const pieces = Math.ceil(Math.abs(delta / 0.72) / 9),
        cx = axis === 'x' ? 132 : 324;
      return Array.from({ length: pieces + 1 }, (_, i) => {
        const t = ((delta / 0.72) * (i / pieces) * Math.PI) / 180;
        const a = new window.DOMPoint(
          cx + 31 * Math.cos(t),
          325 + 31 * Math.sin(t),
        ).matrixTransform(el.getScreenCTM());
        return { x: a.x, y: a.y };
      });
    },
    { axis, delta },
  );
  if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
    const c = await p.context().newCDPSession(p);
    try {
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [coords[0]],
      });
      for (const pt of coords.slice(1))
        await c.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [pt],
        });
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await c.detach();
    }
  } else {
    await p.mouse.move(coords[0].x, coords[0].y);
    await p.mouse.down();
    for (const pt of coords.slice(1)) await p.mouse.move(pt.x, pt.y);
    await p.mouse.up();
  }
}
async function visit(p, press, axis, target) {
  const from = await values(p),
    delta = target - from[axis];
  if (Math.abs(delta) > 0.8) await turnWheel(p, press, axis, delta);
  const after = await values(p),
    other = axis === 'x' ? 'y' : 'x';
  assert.ok(
    Math.abs(after[axis] - target) < 2.5,
    axis + ' ' + after[axis] + ' at ' + target,
  );
  assert.equal(after[other], from[other]);
}
async function mapEntry(p) {
  const code = p.locator('[data-flight-code]');
  return (
    (await code.count()) > 0 &&
    (await code.first().textContent()) !== 'IG1-H-0-D'
  );
}
export const sketcher = {
  root,
  home: button('home'),
  replay: button('replay'),
  keyboardPress,
  async start(p) {
    await ready(p, 'draw');
    assert.deepEqual(await values(p), { x: 99, y: 209 });
    assert.equal(await attr(p, 'earned'), '');
    assert.ok(await p.locator(button('swim')).isDisabled());
    await p.locator('[data-sketch-cue]').waitFor();
  },
  async wrong(p, press) {
    await turnWheel(p, press, 'x', -96);
    assert.equal(await attr(p, 'edge'), 'x');
    assert.equal((await values(p)).x, 53);
    const count = Number(await attr(p, 'strokes'));
    for (let i = 0; i < count; i++) await click(p, press, 'undo');
    assert.deepEqual(await values(p), { x: 99, y: 209 });
    assert.equal(await attr(p, 'earned'), '');
  },
  async first(p, press) {
    const reverse = await mapEntry(p);
    if (reverse) {
      await visit(p, press, 'x', 339);
    } else {
      await visit(p, press, 'y', 113);
      await visit(p, press, 'x', 195);
    }
    assert.equal(await attr(p, 'earned'), reverse ? 'pearl' : 'fan');
  },
  async finish(p, press) {
    const reverse = await mapEntry(p);
    if (reverse) {
      await visit(p, press, 'y', 113);
      await visit(p, press, 'x', 195);
    } else {
      await visit(p, press, 'x', 339);
      await visit(p, press, 'y', 209);
    }
    assert.equal(await attr(p, 'earned'), reverse ? 'pearl,fan' : 'fan,pearl');
    await turnWheel(p, press, 'x', reverse ? -24 : 24);
    const authored = await p
        .locator('[data-sketch-line]')
        .getAttribute('points'),
      end = await values(p);
    await click(p, press, 'swim');
    await ready(p, 'parade');
    assert.equal(
      await p.locator('[data-sketch-line]').getAttribute('points'),
      authored,
    );
    const next = p.locator(button('next'));
    if (await next.isVisible()) for (let i = 0; i < 6; i++) await press(next);
    await p.waitForFunction(
      ({ x, y }) =>
        [...document.querySelectorAll('[data-parade-foal]')].every(
          (el) =>
            Math.abs(el.dataset.routeX - x) < 0.01 &&
            Math.abs(el.dataset.routeY - y) < 0.01,
        ),
      end,
    );
    assert.equal(await p.locator('[data-parade-foal]').count(), 2);
  },
};
