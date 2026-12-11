import assert from 'node:assert/strict';
const root = '[data-waggle-dance]',
  hive = [300, 265];
const patches = { cornflower: [201, 151], poppy: [488, 264] };
const action = (p, n) => p.locator('[data-waggle-action="' + n + '"]');
const attr = (p, n) => p.locator(root).getAttribute('data-waggle-' + n);
const phase = (p, n) =>
  p.locator(root + '[data-waggle-phase="' + n + '"]').waitFor();
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const isTouch = (p) => p.evaluate(() => navigator.maxTouchPoints > 0);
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
export async function paintedLine(p, selector) {
  return p.locator(selector).evaluate((line) => {
    const svg = line.ownerSVGElement,
      m = svg.getScreenCTM().inverse().multiply(line.getScreenCTM());
    function point(x, y) {
      const q = svg.createSVGPoint();
      q.x = x.baseVal.value;
      q.y = y.baseVal.value;
      const r = q.matrixTransform(m);
      return [r.x, r.y];
    }
    return { start: point(line.x1, line.y1), end: point(line.x2, line.y2) };
  });
}
export async function recruit(p, replay = false) {
  return p
    .locator(replay ? '[data-waggle-replay-bee]' : '[data-waggle-recruit]')
    .evaluate((e) => {
      const m = e.ownerSVGElement
        .getScreenCTM()
        .inverse()
        .multiply(e.getScreenCTM());
      return [m.e, m.f];
    });
}
async function dragRun(p, target) {
  const comb = p.locator('[data-waggle-comb]');
  await comb.scrollIntoViewIfNeeded();
  const points = await comb.evaluate(
    (svg, target) =>
      Array.from({ length: 8 }, (_, i) => {
        const q = svg.createSVGPoint();
        q.x = 120 + (target[0] * i) / 7;
        q.y = 103 + (target[1] * i) / 7;
        const pt = q.matrixTransform(svg.getScreenCTM());
        return { x: pt.x, y: pt.y };
      }),
    target,
  );
  if (await isTouch(p)) {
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
    await p.mouse.move(points[0].x, points[0].y);
    await p.mouse.down();
    for (const xy of points.slice(1)) await p.mouse.move(xy.x, xy.y);
    await p.mouse.up();
  }
}
function vector(line) {
  return [line.end[0] - line.start[0], line.end[1] - line.start[1]];
}
const endpoint = (v) => [hive[0] + 2.3 * v[0], hive[1] + 2.3 * v[1]];
export async function aimDance(p, press, target) {
  if (press === keyboardPress) {
    const initial = vector(await paintedLine(p, '[data-waggle-run]')),
      angle = (v) => (Math.atan2(v[1], v[0]) * 180) / Math.PI;
    const turn = ((angle(target) - angle(initial) + 540) % 360) - 180;
    for (let i = 0; i < Math.round(Math.abs(turn) / 45); i++)
      await press(action(p, turn < 0 ? 'left' : 'right'));
    const change = Math.hypot(...target) - Math.hypot(...initial);
    for (let i = 0; i < Math.round(Math.abs(change) / 14); i++)
      await press(action(p, change < 0 ? 'shorter' : 'longer'));
  } else await dragRun(p, target);
  const line = await paintedLine(p, '[data-waggle-run]'),
    v = vector(line);
  assert.ok(distance(line.start, [120, 103]) < 1.5);
  assert.ok(
    distance(v, target) < 2,
    'The actual straight dance should use the chosen direction and length.',
  );
  return v;
}
export async function travel(p, press, command, during, end) {
  await press(command);
  await phase(p, during);
  if (await action(p, 'next').isVisible()) {
    for (let i = 0; i < 4 && (await attr(p, 'phase')) === during; i++)
      await press(action(p, 'next'));
  }
  await phase(p, end);
}
export async function sendRecruit(p, press, v, end) {
  await travel(p, press, action(p, 'send'), 'flying', end);
  const path = await paintedLine(p, '[data-waggle-flight]'),
    bee = await recruit(p),
    expected = endpoint(v);
  assert.ok(
    distance(path.start, hive) < 2 &&
      distance(path.end, expected) < 3 &&
      distance(bee, path.end) < 3,
    'The recruit must follow the actual danced vector from the hive.',
  );
  return { v, path, bee };
}
const nw = (r) => [-r / Math.SQRT2, -r / Math.SQRT2];
async function plan(p, press) {
  if (press === keyboardPress)
    return {
      order: ['poppy', 'cornflower'],
      poppy: [82, 0],
      cornflower: nw(68),
    };
  const narrow = await isTouch(p);
  const near = patches.cornflower,
    far = patches.poppy;
  return {
    order: narrow ? ['poppy', 'cornflower'] : ['cornflower', 'poppy'],
    poppy: [
      (far[0] - hive[0] + (narrow ? -9 : 5)) / 2.3,
      (far[1] - hive[1] + (narrow ? 9 : -6)) / 2.3,
    ],
    cornflower: [
      (near[0] - hive[0] + (narrow ? -4 : 12)) / 2.3,
      (near[1] - hive[1] + (narrow ? 10 : -4)) / 2.3,
    ],
  };
}
async function forage(p, press, id, target, number) {
  const drawing = await aimDance(p, press, target),
    flight = await sendRecruit(p, press, drawing, 'flower');
  assert.ok(distance(flight.bee, patches[id]) < 25);
  await travel(
    p,
    press,
    action(p, 'collect'),
    'returning',
    number === 1 ? 'dance' : 'ready',
  );
  assert.equal(await attr(p, 'count'), String(number));
  return flight;
}
export const waggle = {
  root,
  home: '[data-waggle-action="home"]',
  replay: '[data-waggle-action="replay"]',
  keyboardPress,
  async start(p) {
    await phase(p, 'dance');
    assert.equal(await attr(p, 'count'), '0');
    assert.ok(
      distance(vector(await paintedLine(p, '[data-waggle-run]')), [0, -26]) < 2,
    );
  },
  async wrong(p, press) {
    for (const target of [nw(26), [0, -68]]) {
      const v = await aimDance(p, press, target);
      await sendRecruit(p, press, v, 'grass');
      assert.equal(await attr(p, 'count'), '0');
      await press(action(p, 'again'));
      await phase(p, 'dance');
    }
  },
  async first(p, press) {
    const s = await plan(p, press),
      id = s.order[0];
    await forage(p, press, id, s[id], 1);
  },
  async finish(p, press) {
    const s = await plan(p, press),
      [first, second] = s.order;
    const v = await aimDance(p, press, s[first]),
      repeat = await sendRecruit(p, press, v, 'known');
    assert.equal(await attr(p, 'count'), '1');
    await press(action(p, 'again'));
    await phase(p, 'dance');
    const last = await forage(p, press, second, s[second], 2);
    assert.equal(await attr(p, 'order'), s.order.join(','));
    for (const [i, flight] of [repeat, last].entries()) {
      const saved = await paintedLine(
        p,
        '[data-waggle-stored-route="' + s.order[i] + '"]',
      );
      assert.ok(distance(saved.end, flight.bee) < 2);
    }
    const art = p.locator('[data-waggle-art]'),
      initial = await art.getAttribute('src');
    await press(action(p, 'open'));
    await phase(p, 'hive');
    await art.evaluate((img) => img.decode());
    assert.notEqual(await art.getAttribute('src'), initial);
    for (const [i, flight] of [repeat, last].entries()) {
      const cell = p.locator(
        '[data-waggle-cell="' +
          i +
          '"] [data-waggle-pollen="' +
          s.order[i] +
          '"]',
      );
      assert.ok(
        (await cell.locator('path,circle,ellipse,polygon').count()) > 0,
        'The earned pollen should be visibly drawn in its hive cell.',
      );
      await travel(
        p,
        press,
        p.locator('button[data-waggle-replay="' + i + '"]'),
        'replaying',
        'hive',
      );
      const line = await paintedLine(p, '[data-waggle-recording]'),
        bee = await recruit(p, true);
      assert.ok(
        distance(
          vector(await paintedLine(p, '[data-waggle-replay-run]')),
          flight.v,
        ) < 1,
      );
      assert.ok(
        distance(line.start, flight.path.start) < 2 &&
          distance(line.end, flight.bee) < 2 &&
          distance(bee, flight.bee) < 2,
        'The recording should replay the child’s original measured dance.',
      );
    }
    await action(p, 'replay').waitFor();
  },
};
