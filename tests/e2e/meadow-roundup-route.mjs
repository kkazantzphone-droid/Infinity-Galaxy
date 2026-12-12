import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';

const root = '[data-roundup]';
const action = (name) => '[data-roundup-action="' + name + '"]';
const fields = new WeakMap();
const use = (page, press, name) => press(page.locator(action(name)));
export async function readMeadow(page) {
  return page.locator(root).evaluate((b) => {
    const pair = (text) => text.split(',').map(Number);
    return {
      lane: +b.dataset.roundupLane,
      ready: b.dataset.roundupReady === 'true',
      centre: pair(b.dataset.roundupCentre),
      dog: pair(b.dataset.roundupPosition),
      lambs: [...b.querySelectorAll('[data-roundup-lamb]')]
        .map((e) => {
          const id = e.dataset.roundupLamb;
          return {
            id,
            at: pair(e.dataset.roundupAt),
            home: e.dataset.roundupHome === 'true',
            image: e.querySelector('image').getAttribute('href'),
            trail: b
              .querySelector('[data-roundup-trail="' + id + '"]')
              .getAttribute('d'),
          };
        })
        .sort((a, b) => a.id.localeCompare(b.id)),
    };
  });
}
export async function leadDog(page, target, { cancel = false, held } = {}) {
  const scene = page.locator('[data-roundup-scene]');
  await scene.scrollIntoViewIfNeeded();
  const { start, end, touch } = await scene.evaluate((svg, [u, v]) => {
    const lane = +svg.closest('[data-roundup]').dataset.roundupLane;
    const dog = svg.querySelector('[data-roundup-dog]');
    const matrix = dog.transform.baseVal.consolidate().matrix;
    const points = [
      [matrix.e, matrix.f - 5],
      lane === 0
        ? [55 + 1.36 * u, 199 + 0.99 * v - 5]
        : [295 + 1.65 * v, 337 - 0.79 * u - 5],
    ].map(([x, y]) => {
      const q = new window.DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
      return { x: q.x, y: q.y };
    });
    return {
      start: points[0],
      end: points[1],
      touch: navigator.maxTouchPoints > 0,
    };
  }, target);
  const session = touch ? await page.context().newCDPSession(page) : null;
  const send = (type, point) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: point ? [point] : [],
    });
  try {
    if (session) await send('touchStart', start);
    else {
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
    }
    for (let i = 1; i <= 7; i++) {
      const xy = {
        x: start.x + ((end.x - start.x) * i) / 7,
        y: start.y + ((end.y - start.y) * i) / 7,
      };
      if (session) await send('touchMove', xy);
      else await page.mouse.move(xy.x, xy.y);
    }
    if (held) await held();
    if (session) await send(cancel ? 'touchCancel' : 'touchEnd');
    else await page.mouse.up();
  } finally {
    if (session) await session.detach();
  }
}
export async function guideFlock(page, press, targetV) {
  let state = await readMeadow(page);
  const lane = state.lane;
  for (let turn = 0; turn < 35 && !state.ready; turn++) {
    const delta = state.centre[1] - targetV;
    const side =
      lane === 0
        ? delta > 11
          ? 'down'
          : delta < -11
            ? 'up'
            : 'left'
        : delta > 11
          ? 'right'
          : delta < -11
            ? 'left'
            : 'down';
    await use(page, press, side);
    state = await readMeadow(page);
  }
  assert.ok(state.ready, 'Every lamb followed the gate opening');
  assert.equal(state.lambs.length, lane === 0 ? 3 : 4);
  for (const lamb of state.lambs) {
    assert.ok(lamb.home);
    assert.ok(lamb.at[0] > 266);
    assert.ok(lamb.trail.split('L').length > 6);
  }
  return state.lambs;
}
export const roundup = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(page) {
    await page
      .locator(root + '[data-roundup-lane="0"][data-roundup-phase="field"]')
      .waitFor();
    const s = await readMeadow(page);
    assert.deepEqual(s.dog, [61, -49]);
    assert.equal(s.lambs.length, 3);
    assert.ok(!s.ready);
  },
  async wrong(page, press, observe) {
    if (press !== keyboardPress) {
      const before = await readMeadow(page);
      if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
        await leadDog(page, [109, -19], {
          cancel: true,
          held: async () => {
            const moved = await readMeadow(page);
            assert.notDeepEqual(moved.dog, before.dog);
          },
        });
        assert.deepEqual(await readMeadow(page), before);
      }
      await leadDog(page, [100, -34]);
      assert.notDeepEqual(
        (await readMeadow(page)).lambs.map((l) => l.at),
        before.lambs.map((l) => l.at),
      );
    }
    await use(page, press, 'down');
    await use(page, press, 'down');
    let blocked = false;
    for (let turn = 0; turn < 16 && !blocked; turn++) {
      await use(page, press, 'left');
      blocked =
        (await page.locator(root).getAttribute('data-roundup-note')) ===
        'hedge';
    }
    assert.ok(blocked, 'A real sheep must meet the closed part of the fence');
    const stopped = await readMeadow(page);
    assert.ok(!stopped.ready);
    assert.ok(
      stopped.lambs.some((s) => !s.home && Math.abs(s.at[0] - 256) < 0.03),
    );
    await observe?.('lambs-stopped-at-the-hedge');
  },
  async first(page, press, observe) {
    const harbour = await atStoryHarbour(page);
    const first = await guideFlock(page, press, harbour ? 28 : 44);
    fields.set(page, { first, harbour });
    await use(page, press, 'visit');
    await page.locator(root + '[data-roundup-lane="1"]').waitFor();
    assert.equal((await readMeadow(page)).lambs.length, 4);
    await observe?.('first-three-lambs-home');
  },
  async finish(page, press, observe) {
    const { first, harbour } = fields.get(page);
    const second = await guideFlock(page, press, harbour ? -23 : -41);
    await use(page, press, 'visit');
    await page.locator(root + '[data-roundup-phase="supper"]').waitFor();
    for (const [i, lambs] of [first, second].entries()) {
      await use(page, press, i ? 'second' : 'first');
      const pen = page.locator('[data-roundup-paddock="' + i + '"]');
      assert.equal(await pen.getAttribute('data-roundup-selected'), 'true');
      for (const lamb of lambs) {
        const trail = pen.locator(
          '[data-roundup-supper-trail="' + lamb.id + '"]',
        );
        assert.equal(
          await trail.getAttribute('data-roundup-source-path'),
          lamb.trail,
        );
        const outline = await trail.getAttribute('d');
        assert.equal(outline.split('L').length, lamb.trail.split('L').length);
        assert.equal(
          await pen
            .locator('[data-roundup-guest="' + lamb.id + '"]')
            .getAttribute('href'),
          lamb.image,
        );
      }
    }
    await observe?.('both-original-flocks-and-trails');
  },
};
