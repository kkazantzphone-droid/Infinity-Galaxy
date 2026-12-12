import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-canopy-climb]';
const field = '[data-canopy-field]';
const act = (name) => 'button[data-canopy-action="' + name + '"]';
const branch = (p, id) => p.locator('[data-canopy-node="' + id + '"]');
export const grips = [
  [53, 122],
  [115, 214],
  [176, 100],
  [207, 260],
  [273, 148],
  [304, 293],
  [368, 78],
  [393, 207],
  [463, 104],
  [465, 277],
  [545, 174],
];
const hands = async (p) =>
  (await p.locator(root).getAttribute('data-canopy-hands'))
    .split(',')
    .map(Number);
const stops = async (p) =>
  (await p.locator('[data-canopy-trail]').getAttribute('data-stops'))
    .split(',')
    .map(Number);
const plans = new WeakMap();
export async function reachAcross(p, from, to, { held, cancel = false } = {}) {
  const stage = p.locator(field);
  await stage.scrollIntoViewIfNeeded();
  const route = await stage.evaluate(
    (el, [a, b]) =>
      Array.from({ length: 7 }, (_, i) => {
        const point = new window.DOMPoint(
          a[0] + ((b[0] - a[0]) * i) / 6,
          a[1] + ((b[1] - a[1]) * i) / 6,
        ).matrixTransform(el.getScreenCTM());
        return { x: point.x, y: point.y };
      }),
    [from, to],
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0);
  const session = touch ? await p.context().newCDPSession(p) : null;
  const finger = (type, point) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: point ? [point] : [],
    });
  try {
    if (touch) await finger('touchStart', route[0]);
    else {
      await p.mouse.move(route[0].x, route[0].y);
      await p.mouse.down();
    }
    for (const xy of route.slice(1)) {
      if (touch) await finger('touchMove', xy);
      else await p.mouse.move(xy.x, xy.y);
    }
    if (held) {
      await p.evaluate(
        () =>
          new Promise((r) =>
            window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
          ),
      );
      await held();
    }
    if (touch) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (session) await session.detach();
  }
}
async function move(p, press, id) {
  const before = await hands(p),
    trail = await stops(p),
    distance = (node) =>
      Math.hypot(grips[node][0] - grips[id][0], grips[node][1] - grips[id][1]),
    moving = distance(before[0]) > distance(before[1]) ? 0 : 1,
    anchor = before[1 - moving];
  assert.ok(distance(anchor) <= 166 && !before.includes(id));
  if (press === keyboardPress) await press(branch(p, id));
  else await reachAcross(p, grips[before[moving]], grips[id]);
  const next = await hands(p);
  assert.equal(next[1 - moving], anchor);
  assert.equal(next[moving], id);
  assert.deepEqual(await stops(p), [...trail, id]);
}
export const canopy = {
  root,
  home: act('home'),
  replay: act('replay'),
  keyboardPress,
  async start(p) {
    await p
      .locator(root + '[data-canopy-phase="climb"][data-canopy-hands="0,1"]')
      .waitFor();
    assert.deepEqual(await stops(p), [0, 1]);
    const code = p.locator('[data-flight-code]');
    const low =
      (await code.count()) &&
      (await code.first().textContent()) !== 'IG1-H-0-D';
    plans.set(
      p,
      low
        ? { first: 3, second: 4, rest: [5, 4, 5, 7, 9, 10], flower: 'gold' }
        : { first: 2, second: 4, rest: [3, 2, 6, 8, 10], flower: 'pink' },
    );
  },
  async wrong(p, press) {
    if (press === keyboardPress) await press(branch(p, 9));
    else await reachAcross(p, grips[0], grips[9]);
    assert.equal(
      await p.locator(root).getAttribute('data-canopy-result'),
      'far',
    );
    assert.deepEqual(await hands(p), [0, 1]);
    assert.deepEqual(await stops(p), [0, 1]);
    if (
      press !== keyboardPress &&
      (await p.evaluate(() => navigator.maxTouchPoints > 0))
    ) {
      await reachAcross(p, grips[0], grips[2], { cancel: true });
      assert.deepEqual(await hands(p), [0, 1]);
      assert.deepEqual(await stops(p), [0, 1]);
    }
  },
  async first(p, press) {
    const route = plans.get(p);
    await move(p, press, route.first);
    await move(p, press, route.second);
    await press(p.locator(act('undo')));
    assert.deepEqual(await stops(p), [0, 1, route.first]);
    await move(p, press, route.second);
  },
  async finish(p, press) {
    const route = plans.get(p);
    for (const id of route.rest) {
      if (id === 9) {
        const trail = await stops(p);
        await press(branch(p, 10));
        assert.equal(
          await p.locator(root).getAttribute('data-canopy-result'),
          'need',
        );
        assert.deepEqual(await stops(p), [...trail, 10]);
        assert.equal(
          await p.locator(root).getAttribute('data-canopy-phase'),
          'climb',
        );
        await press(p.locator(act('undo')));
        assert.deepEqual(await stops(p), trail);
      }
      await move(p, press, id);
      if (id === 8 || id === 9)
        assert.equal(
          await p.locator(root).getAttribute('data-canopy-orchid'),
          route.flower,
        );
    }
    await p.locator(root + '[data-canopy-phase="nest"]').waitFor();
    assert.deepEqual(await stops(p), [
      0,
      1,
      route.first,
      route.second,
      ...route.rest,
    ]);
  },
};
