import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

const root = '[data-pottery-wheel]';
const bands = ['rim', 'belly', 'foot'];
const initial = [70, 58, 70];
const wheel = { x: 325, bowl: [170, 224, 292], jar: [116, 199, 292] };
const fired = new WeakMap();
const phase = (p, name) =>
  p.locator(`${root}[data-pottery-phase="${name}"]`).waitFor();
const field = (p, name) => p.locator(root).getAttribute('data-pottery-' + name);
const action = (p, name) => p.locator(`[data-pottery-action="${name}"]`);
const order = (p, id) => p.locator(`[data-pottery-order="${id}"]`);
const isTouch = (p) =>
  p.evaluate(() => globalThis.navigator.maxTouchPoints > 0);

async function tabTo(locator) {
  const page = locator.page();
  const limit = await locator.evaluate(
    (el) =>
      el.ownerDocument.querySelectorAll('button,select,input,[tabindex]')
        .length + 4,
  );
  for (let i = 0; i < limit; i++) {
    if (await locator.evaluate((el) => el.ownerDocument.activeElement === el))
      return;
    await page.keyboard.press('Tab');
  }
  assert.fail('Tab could not reach ' + locator);
}
async function keyboardPress(locator) {
  await tabTo(locator);
  await locator.page().keyboard.press('Space');
}
async function choose(p, press, id) {
  if ((await field(p, 'active')) !== id) await press(order(p, id));
  await phase(p, 'shape');
  assert.equal(await field(p, 'active'), id);
}
async function pathView(locator) {
  return locator.evaluate((el) => {
    const b = el.getBBox(),
      d = el.getAttribute('d');
    return { d, width: b.width, height: b.height };
  });
}
async function clay(p) {
  const path = await pathView(p.locator('[data-pottery-clay]'));
  const widths = await Promise.all(
    bands.map((b) =>
      p
        .locator(`[data-pottery-handle="${b}"]`)
        .getAttribute('data-pottery-width')
        .then(Number),
    ),
  );
  assert.ok(path.width > 0 && path.height > 0 && path.d);
  assert.ok(widths.every(Number.isFinite));
  const active = await field(p, 'active');
  const contour = await p.locator('[data-pottery-clay]').evaluate(
    (el, ys) => {
      const extremes = ys.map(() => [Infinity, -Infinity]);
      const length = el.getTotalLength(),
        steps = Math.ceil(length / 1.5);
      let a = el.getPointAtLength(0);
      for (let i = 1; i <= steps; i++) {
        const b = el.getPointAtLength((length * i) / steps);
        ys.forEach((y, j) => {
          if (
            Math.min(a.y, b.y) <= y &&
            y <= Math.max(a.y, b.y) &&
            a.y !== b.y
          ) {
            const x = a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
            extremes[j][0] = Math.min(extremes[j][0], x);
            extremes[j][1] = Math.max(extremes[j][1], x);
          }
        });
        a = b;
      }
      return extremes;
    },
    wheel[active].map((y) => y - 307),
  );
  for (const [i, [left, right]] of contour.entries())
    assert.ok(
      Math.abs(left + widths[i]) < 2 && Math.abs(right - widths[i]) < 2,
      'Both painted sides must pass through the ' + bands[i] + ' handles.',
    );
  return { ...path, widths };
}
async function selectWithKeys(p, band) {
  await tabTo(p.locator('[data-pottery-scene]'));
  const target = bands.indexOf(band);
  for (let i = 0; i < 3; i++) {
    const current = bands.indexOf(await field(p, 'band'));
    assert.notEqual(current, -1);
    if (current === target) return;
    await p.keyboard.press(current > target ? 'ArrowUp' : 'ArrowDown');
  }
  assert.equal(await field(p, 'band'), band);
}

// Coordinates come from the physical pottery. Touch and mouse move one real
// edge continuously; the keyboard moves the same band in twelve-unit steps.
async function dragEdge(p, id, band, from, to, side) {
  const scene = p.locator('[data-pottery-scene]');
  await scene.scrollIntoViewIfNeeded();
  const ys = wheel[id];
  const [start, end] = await p.locator('[data-pottery-track]').evaluate(
    (svg, { from, to, side, y, cx }) => {
      return [from, to].map((w) => {
        const v = svg.createSVGPoint();
        v.x = cx + side * w;
        v.y = y;
        const point = v.matrixTransform(svg.getScreenCTM());
        return { x: point.x, y: point.y };
      });
    },
    { from, to, side, y: ys[bands.indexOf(band)], cx: wheel.x },
  );
  async function checkMidpoint() {
    const shown = (await clay(p)).widths[bands.indexOf(band)];
    assert.ok(
      Math.abs(shown - (from + to) / 2) < 2,
      'The painted clay follows the hand before it is released.',
    );
  }
  if (!(await isTouch(p))) {
    await p.mouse.move(start.x, start.y);
    await p.mouse.down();
    await p.mouse.move((start.x + end.x) / 2, (start.y + end.y) / 2, {
      steps: 5,
    });
    await checkMidpoint();
    await p.mouse.move(end.x, end.y, { steps: 5 });
    await p.mouse.up();
    return;
  }
  const c = await p.context().newCDPSession(p);
  try {
    await c.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [start],
    });
    for (let i = 1; i <= 8; i++) {
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: start.x + ((end.x - start.x) * i) / 8, y: start.y }],
      });
      await sleep(12);
      if (i === 4) await checkMidpoint();
    }
    await c.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
  } finally {
    await c.detach();
  }
}
export async function shapeBand(p, press, id, band, to, side = 1) {
  const index = bands.indexOf(band),
    before = await clay(p),
    from = before.widths[index];
  if (Math.abs(from - to) < 1) return before;
  if (press === keyboardPress) {
    await selectWithKeys(p, band);
    const steps = Math.round(Math.abs(to - from) / 12);
    assert.ok(steps > 0);
    for (let i = 0; i < steps; i++)
      await p.keyboard.press(to > from ? 'ArrowRight' : 'ArrowLeft');
  } else {
    await dragEdge(p, id, band, from, to, side);
  }
  const next = await clay(p);
  for (const [i, w] of next.widths.entries()) {
    if (i === index)
      assert.ok(
        Math.abs(w - to) < 2,
        `${id} ${band} should reach ${to}; it reached ${w}.`,
      );
    else assert.equal(w, before.widths[i], 'Only the chosen clay band moves.');
  }
  assert.notEqual(
    next.d,
    before.d,
    'The clay outline must change on the wheel.',
  );
  assert.equal(await field(p, 'band'), band);
  return next;
}
async function build(p, press, id, targets, side) {
  const outline = await pathView(p.locator('[data-pottery-outline]'));
  for (const [i, b] of bands.entries())
    await shapeBand(p, press, id, b, targets[i], side);
  assert.deepEqual(
    await pathView(p.locator('[data-pottery-outline]')),
    outline,
    'The pictured order stays fixed while the clay moves.',
  );
  return clay(p);
}
async function glaze(container, id) {
  const mark = id === 'bowl' ? 'blue-loops' : 'ochre-dots';
  return container.evaluate((el, mark) => {
    const body = el.querySelector('[data-pottery-vessel]');
    const gradientId = body.getAttribute('fill').match(/^url\(#(.+)\)$/)[1];
    const gradient = el.ownerDocument.getElementById(gradientId);
    const motif = el.querySelector('[data-pottery-glaze="' + mark + '"]');
    if (!motif) throw new Error('Missing fired decoration: ' + mark);
    const ink = [
      motif,
      ...motif.querySelectorAll('circle,ellipse,path,polyline'),
    ]
      .filter((shape) => shape.matches('circle,ellipse,path,polyline'))
      .map((shape) => {
        const style = el.ownerDocument.defaultView.getComputedStyle(shape);
        return {
          type: shape.tagName,
          d: shape.getAttribute('d'),
          x: shape.getAttribute('cx'),
          y: shape.getAttribute('cy'),
          r: shape.getAttribute('r'),
          points: shape.getAttribute('points'),
          fill: style.fill,
          stroke: style.stroke,
        };
      });
    if (ink.length === 0)
      throw new Error('The decoration should contain painted geometry.');
    return {
      mark,
      ink,
      colours: [...gradient.querySelectorAll('stop')].map(
        (stop) => el.ownerDocument.defaultView.getComputedStyle(stop).stopColor,
      ),
    };
  }, mark);
}
async function fire(p, press, id, profile) {
  await press(action(p, 'check'));
  await phase(p, 'review');
  assert.equal((await pathView(p.locator('[data-pottery-clay]'))).d, profile.d);
  if (press === keyboardPress)
    assert.ok(
      await action(p, 'fire').evaluate(
        (el) => el === el.ownerDocument.activeElement,
      ),
    );
  await press(action(p, 'fire'));
  assert.equal(await order(p, id).getAttribute('data-pottery-fired'), 'true');
  assert.equal(
    (await pathView(order(p, id).locator('[data-pottery-vessel]'))).d,
    profile.d,
  );
  const tile = order(p, id),
    kiln = p.locator(`[data-pottery-kiln-result="${id}"]`);
  assert.equal(
    (await pathView(kiln.locator('[data-pottery-vessel]'))).d,
    profile.d,
  );
  const paint = await glaze(kiln, id);
  assert.deepEqual(await glaze(tile, id), paint);
  fired.get(p).profiles[id] = { ...profile, paint };
}
async function plans(p, press) {
  const keys = press === keyboardPress,
    touch = await isTouch(p);
  return {
    first: keys || touch ? 'jar' : 'bowl',
    second: keys || touch ? 'bowl' : 'jar',
    bowl: keys ? [106, 94, 46] : touch ? [111, 82, 40] : [101, 90, 49],
    jar: keys ? [46, 94, 58] : touch ? [51, 99, 53] : [40, 90, 49],
  };
}

export const pottery = {
  root,
  home: '[data-pottery-action="home"]',
  replay: '[data-pottery-action="replay"]',
  keyboardPress,
  async start(p) {
    await phase(p, 'choose');
    assert.equal(await field(p, 'count'), '0');
    for (const id of ['bowl', 'jar'])
      assert.equal(
        await order(p, id).getAttribute('data-pottery-fired'),
        'false',
      );
    await p.locator('[data-pottery-art]').evaluate((img) => img.decode());
    fired.set(p, {
      profiles: {},
      opening: await p.locator('[data-pottery-art]').getAttribute('src'),
    });
  },
  async wrong(p, press) {
    const { first } = await plans(p, press);
    await choose(p, press, first);
    const before = await clay(p);
    assert.deepEqual(before.widths, initial);
    await press(action(p, 'check'));
    await phase(p, 'shape');
    assert.equal(await field(p, 'feedback'), 'retry');
    if (press === keyboardPress)
      assert.ok(
        await p
          .locator('[data-pottery-scene]')
          .evaluate((el) => el === el.ownerDocument.activeElement),
      );
    assert.deepEqual(await clay(p), before);
    assert.equal(await field(p, 'count'), '0');
    // One control press, then Undo. A separate stroke later tests continuous shaping.
    await press(p.locator('[data-pottery-select="belly"]'));
    await press(action(p, 'wide'));
    const changed = await clay(p);
    assert.deepEqual(changed.widths, [70, 70, 70]);
    assert.notEqual(changed.d, before.d);
    await press(action(p, 'undo'));
    assert.deepEqual(await clay(p), before);
    if (press !== keyboardPress) {
      await shapeBand(p, press, first, 'rim', 94, -1);
      await press(action(p, 'undo'));
      assert.deepEqual(
        await clay(p),
        before,
        'One Undo restores the whole drag.',
      );
    }
  },
  async first(p, press) {
    const plan = await plans(p, press);
    await choose(p, press, plan.first);
    await shapeBand(p, press, plan.first, 'rim', plan[plan.first][0], -1);
    const partial = await clay(p);
    await choose(p, press, plan.second);
    assert.deepEqual((await clay(p)).widths, initial);
    const other = await shapeBand(p, press, plan.second, 'foot', 58);
    await choose(p, press, plan.first);
    assert.deepEqual(await clay(p), partial);
    fired.get(p).other = other;
    const done = await build(p, press, plan.first, plan[plan.first], -1);
    await fire(p, press, plan.first, done);
    assert.equal(await field(p, 'count'), '1');
  },
  async finish(p, press) {
    const plan = await plans(p, press),
      record = fired.get(p);
    await choose(p, press, plan.second);
    assert.deepEqual(await clay(p), record.other);
    await press(action(p, 'check'));
    assert.equal(await field(p, 'feedback'), 'retry');
    assert.equal(
      await order(p, plan.first).getAttribute('data-pottery-fired'),
      'true',
    );
    const done = await build(p, press, plan.second, plan[plan.second], 1);
    await fire(p, press, plan.second, done);
    await phase(p, 'ready');
    assert.equal(await field(p, 'count'), '2');
    assert.equal(await p.locator('[data-pottery-market]').count(), 0);
    await press(action(p, 'market'));
    await phase(p, 'market');
    const art = p.locator('[data-pottery-art]');
    await art.evaluate((img) => img.decode());
    assert.notEqual(await art.getAttribute('src'), record.opening);
    for (const id of ['bowl', 'jar']) {
      const shop = p.locator(`[data-pottery-market="${id}"]`);
      const vessel = shop.locator('[data-pottery-vessel]');
      await vessel.waitFor();
      const finished = await pathView(vessel);
      assert.equal(
        finished.d,
        record.profiles[id].d,
        'The market should display the actual vessel the player fired.',
      );
      assert.deepEqual(await glaze(shop, id), record.profiles[id].paint);
    }
    assert.notDeepEqual(
      record.profiles.jar.paint.colours,
      record.profiles.bowl.paint.colours,
    );
    await action(p, 'replay').waitFor();
  },
};
