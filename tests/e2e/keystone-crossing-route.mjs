import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-keystone-crossing]',
  scene = '[data-arch-scene]';
const selector = (name, value) => '[data-arch-' + name + '="' + value + '"]';
const action = (id) => selector('action', id);
const kept = new WeakMap();
const near = (a, b, tol = 0.08) =>
  assert.ok(Math.abs(a - b) < tol, 'expected ' + a + ' near ' + b);
const result = (page) => page.locator(root).getAttribute('data-arch-result');
const pressChoice = (page, press, kind, id) =>
  press(page.locator(selector(kind, id)));
async function origin(page, query) {
  return page.locator(query).evaluate((el) => {
    const svg = el.closest('[data-arch-scene]'),
      m = svg.getScreenCTM().inverse().multiply(el.getScreenCTM());
    return { x: m.e, y: m.f };
  });
}
async function drag(page, from, to, inspect) {
  const board = page.locator(scene);
  await board.scrollIntoViewIfNeeded();
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const screen = await board.evaluate(
    (svg, points) =>
      points.map((p) => {
        const q = new window.DOMPoint(p.x, p.y).matrixTransform(
          svg.getScreenCTM(),
        );
        return { x: q.x, y: q.y };
      }),
    [from, middle, to],
  );
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const client = touch ? await page.context().newCDPSession(page) : null;
  const send = (type, p) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: p ? [{ ...p, radiusX: 2, radiusY: 2 }] : [],
    });
  try {
    if (client) await send('touchStart', screen[0]);
    else {
      await page.mouse.move(screen[0].x, screen[0].y);
      await page.mouse.down();
    }
    for (const [i, p] of screen.slice(1).entries()) {
      if (client) await send('touchMove', p);
      else await page.mouse.move(p.x, p.y);
      if (i === 0 && inspect) {
        await board.evaluate(
          () =>
            new Promise((r) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(r),
              ),
            ),
        );
        await inspect(middle);
      }
    }
    if (client) await send('touchEnd', null);
    else await page.mouse.up();
  } finally {
    await client?.detach();
  }
}
async function place(page, press, part, direct) {
  const query = selector('stone', part),
    point = await origin(page, selector('seat', part));
  if (direct && press !== keyboardPress) {
    await drag(page, await origin(page, query), point, async (mid) => {
      const current = await origin(page, query);
      near(current.x, mid.x, 1.5);
      near(current.y, mid.y, 1.5);
    });
  } else {
    await pressChoice(page, press, 'part', part);
    await press(page.locator(action('fit')));
  }
  assert.equal(await result(page), 'fit');
  const now = await origin(page, query);
  near(now.x, point.x);
  near(now.y, point.y);
}
async function stoneOutlines(scope) {
  return scope
    .locator('[data-arch-block]')
    .evaluateAll((stones) =>
      stones
        .map((el) => [
          Number(el.dataset.archBlock),
          el.querySelector('polygon').getAttribute('points'),
        ])
        .sort(([a], [b]) => a - b),
    );
}
async function build(page, press, who, cap, order) {
  await pressChoice(page, press, 'cap', cap);
  for (const [i, p] of order.entries()) await place(page, press, p, i === 0);
  const content = page.locator(root);
  assert.equal(await content.getAttribute('data-arch-stable'), 'true');
  const gaps = await content.evaluate((el) => {
    const q = (i, side) =>
      el.querySelector(
        '[data-arch-block="' + i + '"] [data-arch-face-' + side + ']',
      );
    function point(line, n) {
      return new window.DOMPoint(
        line['x' + n].baseVal.value,
        line['y' + n].baseVal.value,
      ).matrixTransform(line.getScreenCTM());
    }
    return [1, 2, 3, 4].flatMap((i) =>
      [1, 2].map((n) => {
        const a = point(q(i - 1, 'right'), n),
          b = point(q(i, 'left'), n);
        return Math.hypot(a.x - b.x, a.y - b.y);
      }),
    );
  });
  assert.ok(gaps.every((n) => n < 0.06));
  await press(page.locator(action('keep')));
  assert.equal(await result(page), 'try');
  const old = await origin(page, selector('stone', 'key'));
  if (press === keyboardPress) await press(page.locator(action('lower')));
  else
    await drag(page, { x: 531, y: 208 }, { x: 531, y: 278 }, async () => {
      const p = await origin(page, '[data-arch-former]');
      assert.ok(p.y > 20 && p.y < 80);
    });
  assert.equal(await result(page), 'stood');
  const after = await origin(page, selector('stone', 'key'));
  near(after.x, old.x);
  near(after.y, old.y);
  assert.equal(await page.locator('[data-arch-compression] circle').count(), 6);
  kept.get(page)[who] = { cap, shapes: await stoneOutlines(content) };
  await press(page.locator(action('keep')));
}
export const keystone = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page.locator(root + '[data-arch-phase="build"]').waitFor();
    kept.set(page, {});
    assert.equal(await page.locator(root).getAttribute('data-arch-kept'), '');
    assert.equal(await page.locator('[data-arch-cue]').count(), 1);
  },
  async wrong(page, press) {
    if (press !== keyboardPress) {
      await drag(page, await origin(page, selector('stone', 'left')), {
        x: 208,
        y: 212,
      });
      assert.equal(await result(page), 'miss');
    }
    await place(page, press, 'left', true);
    const original = await origin(page, selector('stone', 'left'));
    await press(page.locator(action('lower')));
    assert.equal(await result(page), 'slip');
    const bottom = await page
      .locator(selector('stone', 'left') + ' polygon')
      .evaluate((el) => {
        const m = el
          .closest('[data-arch-scene]')
          .getScreenCTM()
          .inverse()
          .multiply(el.getScreenCTM());
        return Math.max(
          ...Array.from(el.points, (p) => p.matrixTransform(m).y),
        );
      });
    near(bottom, 292, 0.04);
    assert.equal(await page.locator('[data-arch-catch]').count(), 1);
    await pressChoice(page, press, 'cap', 'fern');
    assert.equal(await result(page), 'liftFirst');
    await press(page.locator(action('raise')));
    const restored = await origin(page, selector('stone', 'left'));
    near(restored.y, original.y);
    near(restored.x, original.x);
    await pressChoice(page, press, 'part', 'left');
    await press(page.locator(action('remove')));
    assert.equal(await result(page), 'rack');
  },
  async first(page, press) {
    const alternate =
        press === keyboardPress ||
        (await page.evaluate(() => navigator.maxTouchPoints > 0)),
      who = alternate ? 'heron' : 'ducks';
    await pressChoice(page, press, 'crossing', who);
    await build(page, press, who, alternate ? 'fern' : 'sun', [
      'right',
      'key',
      'left',
    ]);
    assert.equal(await page.locator(root).getAttribute('data-arch-kept'), who);
  },
  async finish(page, press) {
    const content = page.locator(root),
      first = await content.getAttribute('data-arch-kept'),
      second = first === 'ducks' ? 'heron' : 'ducks';
    await build(page, press, second, first === 'ducks' ? 'fern' : 'sun', [
      'key',
      'left',
      'right',
    ]);
    assert.equal(
      await content.getAttribute('data-arch-kept'),
      first + ',' + second,
    );
    const old = await page.locator('[data-arch-art]').getAttribute('href');
    await press(page.locator(action('visit')));
    await page.locator(root + '[data-arch-phase="walk"]').waitFor();
    assert.notEqual(
      await page.locator('[data-arch-art]').getAttribute('href'),
      old,
    );
    for (const v of [first, second]) {
      const saved = kept.get(page)[v],
        display = page.locator(selector('display', v));
      assert.equal(await display.getAttribute('data-arch-capstone'), saved.cap);
      assert.deepEqual(await stoneOutlines(display), saved.shapes);
      assert.equal(
        await display.locator('[data-arch-animal]').count(),
        v === 'ducks' ? 3 : 1,
      );
      near(
        Number(await display.getAttribute('data-arch-clearance')),
        v === 'ducks' ? 55 : 100,
      );
    }
    const visitor = (v) => page.locator(selector('visitor', v));
    await press(page.locator(action('step')));
    await press(page.locator(action('step')));
    assert.equal(
      await visitor(first).getAttribute('data-arch-progress'),
      '0.5',
    );
    assert.equal(
      await visitor(first).getAttribute('transform'),
      'translate(355 279) scale(1)',
    );
    await pressChoice(page, press, 'trip', second);
    if (await page.locator(action('cross')).count())
      await page.waitForFunction(
        (v) =>
          Number(
            document.querySelector('[data-arch-visitor="' + v + '"]').dataset
              .archProgress,
          ) === 1,
        second,
      );
    else {
      for (let i = 0; i < 3; i++) await press(page.locator(action('step')));
    }
    assert.equal(await visitor(second).getAttribute('data-arch-progress'), '1');
    assert.equal(
      await visitor(first).getAttribute('data-arch-progress'),
      '0.5',
    );
  },
};
