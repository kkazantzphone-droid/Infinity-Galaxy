import assert from 'node:assert/strict';

const root = '[data-skate-bows]';
const laces = ['berry', 'honey'];
const other = (id) => (id === 'berry' ? 'honey' : 'berry');
const selector = (key, id) => '[data-skate-' + key + '="' + id + '"]';
const phase = (p, name) => p.locator(root + selector('phase', name)).waitFor();
const attr = (p, key) => p.locator(root).getAttribute('data-skate-' + key);
const command = (p, id) => p.locator('button' + selector('action', id));
const select = (p, id) => p.locator('button' + selector('select', id));
const fabric = (p) => p.locator('[data-skate-laces]');
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const touch = (p) => p.evaluate(() => navigator.maxTouchPoints > 0);

async function keyboardPress(b) {
  const p = b.page(),
    n = await p.locator('button,select,[tabindex]').count();
  for (let i = 0; i < n + 4; i++) {
    if (await b.evaluate((el) => el === el.ownerDocument.activeElement)) {
      await p.keyboard.press('Space');
      return;
    }
    await p.keyboard.press('Tab');
  }
  assert.fail('Tab did not reach ' + b);
}

export async function cordShape(p, id) {
  return fabric(p).evaluate((lace, id) => {
    const read = (kind) => {
      const el = lace.querySelector('[data-skate-' + kind + '="' + id + '"]');
      if (!el) return null;
      const path =
        el.tagName.toLowerCase() === 'path' ? el : el.querySelector('path');
      const length = path.getTotalLength(),
        samples = [0, 0.25, 0.5, 0.75, 1].map((f) => {
          const q = path.getPointAtLength(f * length);
          return [q.x, q.y];
        });
      return { d: path.getAttribute('d'), length, samples };
    };
    return { body: read('cord'), loop: read('loop'), tail: read('tail') };
  }, id);
}
async function anchor(p, kind, id) {
  return fabric(p)
    .locator(selector(kind, id))
    .evaluate((el) => {
      const parent = el.closest('[data-skate-laces]'),
        m = parent.getScreenCTM().inverse().multiply(el.getScreenCTM());
      return [m.e, m.f];
    });
}
async function drag(p, path, held) {
  const layer = fabric(p);
  await layer.scrollIntoViewIfNeeded();
  const points = await layer.evaluate(
    (layer, coords) =>
      coords.map(([x, y]) => {
        const q = layer.ownerSVGElement.createSVGPoint();
        q.x = x;
        q.y = y;
        const real = q.matrixTransform(layer.getScreenCTM());
        return { x: real.x, y: real.y };
      }),
    path,
  );
  if (await touch(p)) {
    const session = await p.context().newCDPSession(p);
    try {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [points[0]],
      });
      for (const xy of points.slice(1))
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [xy],
        });
      if (held) await held();
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await session.detach();
    }
  } else {
    await p.mouse.move(points[0].x, points[0].y);
    await p.mouse.down();
    for (const xy of points.slice(1)) await p.mouse.move(xy.x, xy.y);
    if (held) await held();
    await p.mouse.up();
  }
}
export async function moveLace(p, press, id, { miss = false, held } = {}) {
  if (press === keyboardPress) {
    await press(select(p, id));
    await press(command(p, 'move'));
    return;
  }
  await press(select(p, id));
  const source = await anchor(p, 'grip', id);
  const shown = await anchor(p, 'target', id);
  const destination = miss ? [shown[0] + 87, shown[1] + 42] : shown;
  const path = Array.from({ length: 11 }, (_, i) =>
    source.map((v, k) => v + ((destination[k] - v) * i) / 10),
  );
  await drag(p, path, held);
}
async function design(p, press) {
  return press === keyboardPress || (await touch(p))
    ? { base: 'honey', loop: 'berry' }
    : { base: 'berry', loop: 'honey' };
}
async function cross(p, press, id) {
  await moveLace(p, press, id);
  await phase(p, 'tuck');
  assert.equal(await attr(p, 'base-over'), id);
}
export async function proveMiss(p, press, id, expected) {
  const before = await Promise.all(laces.map((k) => cordShape(p, k)));
  if (press === keyboardPress) {
    assert.ok(
      await select(p, other(id)).isDisabled(),
      'The tucked strand must be the one that crossed over.',
    );
    await press(command(p, 'beside'));
  } else await moveLace(p, press, id, { miss: true });
  await phase(p, expected);
  assert.equal(await attr(p, 'miss'), 'true');
  assert.deepEqual(
    await Promise.all(laces.map((k) => cordShape(p, k))),
    before,
    'Missing the opening should return both laces to their last committed positions.',
  );
}
export async function earnedBow(p) {
  const geometry = {};
  for (const [i, id] of laces.entries()) {
    const s = await cordShape(p, id);
    assert.ok(
      distance(s.body.samples[0], [i ? 60 : -60, 30]) < 1,
      'Every lace must begin at its own eyelet.',
    );
    assert.ok(s.loop?.length > 80 && s.tail?.length > 30);
    assert.ok(distance(s.body.samples.at(-1), s.loop.samples[0]) < 13);
    assert.ok(distance(s.loop.samples.at(-1), s.tail.samples[0]) < 2);
    assert.ok(s.tail.samples.at(-1)[1] > 30);
    geometry[id] = s;
  }
  assert.ok(
    distance(
      geometry.berry.tail.samples.at(-1),
      geometry.honey.tail.samples.at(-1),
    ) > 65,
  );
  return geometry;
}

export const skates = {
  root,
  home: selector('action', 'home'),
  replay: selector('action', 'replay'),
  keyboardPress,
  async start(p) {
    await phase(p, 'cross');
    for (const [i, id] of laces.entries()) {
      const shape = await cordShape(p, id);
      assert.ok(distance(shape.body.samples[0], [i ? 60 : -60, 30]) < 1);
      assert.equal(shape.loop, null);
    }
  },
  async wrong(p, press) {
    const { base } = await design(p, press);
    await cross(p, press, base);
    await proveMiss(p, press, base, 'tuck');
  },
  async first(p, press) {
    const { base } = await design(p, press);
    if ((await attr(p, 'phase')) === 'cross') await cross(p, press, base);
    await moveLace(p, press, base);
    await phase(p, 'snug');
    await moveLace(p, press, other(base));
    await phase(p, 'loops');
    assert.equal(await attr(p, 'base-over'), base);
  },
  async finish(p, press) {
    const { base, loop } = await design(p, press);
    await moveLace(p, press, loop);
    await phase(p, 'loops');
    assert.ok((await cordShape(p, loop)).loop);
    assert.equal((await cordShape(p, other(loop))).loop, null);
    await moveLace(p, press, other(loop));
    await phase(p, 'loop-cross');
    await moveLace(p, press, loop);
    await phase(p, 'loop-tuck');
    assert.equal(await attr(p, 'loop-over'), loop);
    await proveMiss(p, press, loop, 'loop-tuck');
    await moveLace(p, press, loop);
    await phase(p, 'pull');
    await moveLace(p, press, other(loop));
    await phase(p, 'ready');
    const bow = await earnedBow(p);
    const art = p.locator('[data-skate-art]'),
      initial = await art.getAttribute('src');
    await press(command(p, 'skate'));
    await phase(p, 'rink');
    await art.evaluate((img) => img.decode());
    assert.notEqual(await art.getAttribute('src'), initial);
    assert.ok(
      await p.locator('[data-skate-skater] [data-skate-laces]').isVisible(),
    );
    assert.deepEqual(await earnedBow(p), bow);
    assert.equal(await attr(p, 'base-over'), base);
    assert.equal(await attr(p, 'loop-over'), loop);
    await command(p, 'replay').waitFor();
  },
};
