import assert from 'node:assert/strict';
const root = '[data-picnic-railway]';
const action = (p, n) => p.locator('[data-rail-action="' + n + '"]');
const attr = (p, n) => p.locator(root).getAttribute('data-rail-' + n);
const phase = (p, n) =>
  p.locator(root + '[data-rail-phase="' + n + '"]').waitFor();
const at = (p, where, phase = 'yard') =>
  p
    .locator(
      root + '[data-rail-phase="' + phase + '"][data-rail-at="' + where + '"]',
    )
    .waitFor();
const close = (a, b, tolerance = 2) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]) <= tolerance;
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
async function selection(p, press) {
  const lower =
    press === keyboardPress ||
    (await p.evaluate(() => navigator.maxTouchPoints > 0));
  return lower ? ['tea', 'berries'] : ['berries', 'tea'];
}
export async function paintedTrain(p) {
  return p.locator('[data-rail-scene]').evaluate((svg) => {
    const inv = svg.getScreenCTM().inverse();
    function point(el, x = 0, y = 0) {
      const m = inv.multiply(el.getScreenCTM()),
        q = svg.createSVGPoint();
      q.x = x;
      q.y = y;
      const pt = q.matrixTransform(m);
      return [+pt.x.toFixed(2), +pt.y.toFixed(2)];
    }
    function hitch(el, id) {
      const h = el.querySelector('[data-rail-hitch="' + id + '"]');
      if (!h) return null;
      return point(h);
    }
    function vehicle(el) {
      if (!el) return null;
      return {
        position: point(el),
        front: hitch(el, 'front'),
        rear: hitch(el, 'rear'),
      };
    }
    return {
      engine: vehicle(svg.querySelector('[data-rail-engine]')),
      wagons: Object.fromEntries(
        [...svg.querySelectorAll('[data-rail-wagon]')].map((e) => [
          e.dataset.railWagon,
          {
            ...vehicle(e),
            attached: e.dataset.railAttached === 'true',
            load: [
              ...e.querySelectorAll(
                '[data-rail-load] path,[data-rail-load] circle,[data-rail-load] rect,[data-rail-load] ellipse,[data-rail-load] polygon',
              ),
            ].map((s) => [
              s.tagName,
              ...[
                'd',
                'x',
                'y',
                'cx',
                'cy',
                'r',
                'rx',
                'ry',
                'points',
                'height',
                'width',
                'transform',
              ].map((k) => s.getAttribute(k)),
              s.ownerDocument.defaultView.getComputedStyle(s).fill,
            ]),
          },
        ]),
      ),
      links: svg.querySelectorAll('[data-rail-link]').length,
    };
  });
}
export async function dragEngine(p, from, to) {
  const scene = p.locator('[data-rail-scene]');
  await scene.scrollIntoViewIfNeeded();
  const points = await scene.evaluate(
    (svg, { from, to }) => {
      const m = svg.getScreenCTM();
      return Array.from({ length: 8 }, (_, i) => {
        const q = svg.createSVGPoint();
        q.x = from[0] + ((to[0] - from[0]) * i) / 7;
        q.y = from[1] + ((to[1] - from[1]) * i) / 7;
        const v = q.matrixTransform(m);
        return { x: v.x, y: v.y };
      });
    },
    { from, to },
  );
  if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
    const client = await p.context().newCDPSession(p);
    try {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [points[0]],
      });
      for (const pt of points.slice(1))
        await client.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [pt],
        });
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await client.detach();
    }
  } else {
    await p.mouse.move(points[0].x, points[0].y);
    await p.mouse.down();
    for (const pt of points.slice(1)) await p.mouse.move(pt.x, pt.y);
    await p.mouse.up();
  }
}
function consist(scene, order) {
  let previous = scene.engine;
  for (const name of order) {
    const w = scene.wagons[name];
    assert.ok(w.attached);
    assert.ok(
      close(previous.rear, w.front, 9),
      'The painted rear hitch must connect to the next wagon’s front hitch.',
    );
    previous = w;
  }
  assert.equal(scene.links, order.length);
}
async function choose(p, press, id) {
  await press(p.locator('button[data-rail-switch="' + id + '"]'));
  assert.equal(await attr(p, 'switch'), id);
}
export async function shunt(p, press, direction, place, stable = 'yard') {
  await press(action(p, direction));
  await at(p, place, stable);
  return paintedTrain(p);
}
async function couple(p, press, name, order) {
  const parked = await paintedTrain(p);
  const last = order.length ? parked.wagons[order.at(-1)] : parked.engine;
  assert.ok(
    close(last.rear, parked.wagons[name].front, 9),
    'Coupling should happen only at the two visible hitch tips.',
  );
  await press(action(p, 'couple'));
  order = [...order, name];
  assert.equal(await attr(p, 'order'), order.join(','));
  const attached = await paintedTrain(p);
  consist(attached, order);
  return attached;
}
export const railway = {
  root,
  home: '[data-rail-action="home"]',
  replay: '[data-rail-action="replay"]',
  keyboardPress,
  async start(p) {
    await at(p, 'station');
    assert.equal(await attr(p, 'order'), '');
    const train = await paintedTrain(p);
    assert.ok(close(train.engine.position, [80, 222]));
    assert.ok(close(train.wagons.berries.position, [505, 134]));
    assert.ok(close(train.wagons.tea.position, [505, 293]));
    assert.equal(train.links, 0);
    assert.ok(train.wagons.berries.load.length && train.wagons.tea.load.length);
    assert.notDeepEqual(train.wagons.berries.load, train.wagons.tea.load);
    await p.locator('[data-rail-art]').evaluate((img) => img.decode());
  },
  async wrong(p, press) {
    const [first] = await selection(p, press),
      parked = await paintedTrain(p);
    await press(action(p, 'couple'));
    assert.equal(await attr(p, 'order'), '');
    assert.deepEqual((await paintedTrain(p)).wagons, parked.wagons);
    if (press !== keyboardPress) {
      await dragEngine(p, [80, 222], [170, 222]);
      assert.equal(await attr(p, 'at'), 'line');
      const partial = await paintedTrain(p);
      assert.ok(close(partial.engine.position, [170, 222], 5));
      assert.deepEqual(partial.wagons, parked.wagons);
      await shunt(p, press, 'forward', 'station');
    }
    await choose(p, press, first);
    const dock = await shunt(p, press, 'back', 'siding');
    assert.ok(close(dock.engine.rear, dock.wagons[first].front, 9));
    const unlatched = await shunt(p, press, 'forward', 'station');
    assert.deepEqual(unlatched.wagons, parked.wagons);
    assert.equal(unlatched.links, 0);
  },
  async first(p, press) {
    const [first, other] = await selection(p, press);
    await choose(p, press, first);
    await shunt(p, press, 'back', 'siding');
    const joined = await couple(p, press, first, []);
    await press(action(p, 'release'));
    assert.equal(await attr(p, 'order'), '');
    const unhooked = await paintedTrain(p);
    assert.ok(!unhooked.wagons[first].attached);
    assert.ok(
      close(unhooked.wagons[first].position, joined.wagons[first].position),
    );
    await couple(p, press, first, []);
    const returned = await shunt(p, press, 'forward', 'station');
    consist(returned, [first]);
    assert.deepEqual(returned.wagons[other], joined.wagons[other]);
    assert.ok(
      !close(
        returned.wagons[first].position,
        joined.wagons[first].position,
        30,
      ),
    );
  },
  async finish(p, press) {
    const [first, other] = await selection(p, press);
    const onPlatform = await paintedTrain(p);
    await press(action(p, 'couple'));
    assert.equal(await attr(p, 'order'), first);
    consist(await paintedTrain(p), [first]);
    await choose(p, press, other);
    const contact = await shunt(p, press, 'back', 'siding');
    consist(contact, [first]);
    assert.deepEqual(contact.wagons[other], onPlatform.wagons[other]);
    await couple(p, press, other, [first]);
    consist(await shunt(p, press, 'forward', 'station', 'ready'), [
      first,
      other,
    ]);
    const art = p.locator('[data-rail-art]'),
      initial = await art.getAttribute('src');
    await press(action(p, 'depart'));
    await art.evaluate((img) => img.decode());
    assert.notEqual(await art.getAttribute('src'), initial);
    if (await action(p, 'next').isVisible()) {
      for (let i = 0; i < 5 && (await attr(p, 'phase')) === 'meadow'; i++)
        await press(action(p, 'next'));
    }
    await phase(p, 'picnic');
    const final = await paintedTrain(p);
    assert.ok(close(final.engine.position, [133, 275]));
    assert.ok(close(final.wagons[first].position, [187, 275]));
    assert.ok(close(final.wagons[other].position, [241, 275]));
    for (const id of [first, other])
      assert.deepEqual(final.wagons[id].load, onPlatform.wagons[id].load);
    assert.equal(await attr(p, 'order'), [first, other].join(','));
    consist(final, [first, other]);
    assert.ok(
      final.engine.position[0] < final.wagons[first].position[0] &&
        final.wagons[first].position[0] < final.wagons[other].position[0],
    );
    await action(p, 'replay').waitFor();
  },
};
