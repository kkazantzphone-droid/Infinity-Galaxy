import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-snow-hares]';
const action = (id) => '[data-hare-action="' + id + '"]';
const firstHares = new WeakMap();
async function observeSnow(p) {
  return p.locator(root).evaluate((b) => ({
    position: b.dataset.harePosition.split(',').map(Number),
    snow: +b.dataset.hareSnow,
    radius: +b.dataset.hareRadius,
    turn: +b.dataset.hareTurn,
    phase: b.dataset.harePhase,
    note: b.dataset.hareNote,
    harvest: b.dataset.hareHarvest,
    path: b.querySelector('[data-hare-trail]')?.getAttribute('d'),
  }));
}
export async function rollBall(page, to, { cancel = false, held } = {}) {
  const field = page.locator('[data-hare-scene]');
  await field.scrollIntoViewIfNeeded();
  const { start, end, touch } = await field.evaluate((svg, target) => {
    const m = svg
      .querySelector('[data-hare-ball]')
      .transform.baseVal.consolidate().matrix;
    const [start, end] = [[m.e, m.f], target].map(([x, y]) => {
      const xy = new window.DOMPoint(x + 6, y - 8).matrixTransform(
        svg.getScreenCTM(),
      );
      return { x: xy.x, y: xy.y };
    });
    return { start, end, touch: navigator.maxTouchPoints > 0 };
  }, to);
  const c = touch ? await page.context().newCDPSession(page) : null;
  const dispatch = (type, point) =>
    c.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: point ? [point] : [],
    });
  try {
    if (c) await dispatch('touchStart', start);
    else {
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
    }
    for (let n = 1; n <= 8; n++) {
      const q = {
        x: start.x + ((end.x - start.x) * n) / 8,
        y: start.y + ((end.y - start.y) * n) / 8,
      };
      if (c) await dispatch('touchMove', q);
      else await page.mouse.move(q.x, q.y);
    }
    if (held) {
      await page.evaluate(
        () =>
          new Promise((r) =>
            window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
          ),
      );
      await held();
    }
    if (c) await dispatch(cancel ? 'touchCancel' : 'touchEnd');
    else await page.mouse.up();
  } finally {
    if (c) await c.detach();
  }
}
async function nearCollar(p, press, observe) {
  await press(p.locator(action('scarf')));
  const miss = await observeSnow(p);
  assert.equal(miss.phase, 'roll');
  assert.equal(miss.note, 'small');
  assert.equal(miss.snow, 0);
  if (
    press !== keyboardPress &&
    (await p.evaluate(() => navigator.maxTouchPoints > 0))
  ) {
    await rollBall(p, [382, 168], {
      cancel: true,
      held: async () => assert.ok((await observeSnow(p)).snow > 0),
    });
    assert.deepEqual(await observeSnow(p), miss);
  }
  await observe?.('small-ball-loose-scarf');
}
async function makeHare(p, press, round, observe) {
  const harbour = await atStoryHarbour(p);
  if (press === keyboardPress) {
    const forward = round ? 'left' : 'right';
    const moves = [
      forward,
      forward,
      harbour ? 'up' : 'down',
      ...Array(round ? 7 : 6).fill(forward),
      'up',
    ];
    for (const move of moves) await press(p.locator(action(move)));
  } else {
    const to = round ? [102, harbour ? 160 : 185] : [480, harbour ? 140 : 175];
    await rollBall(p, to);
    const rolled = await observeSnow(p);
    assert.ok(rolled.position.every((v, i) => Math.abs(v - to[i]) < 1.6));
    assert.notEqual(rolled.turn, 0);
  }
  await press(p.locator(action('scarf')));
  const ears = harbour === (round === 0) ? 'twigs' : 'leaves';
  await press(p.locator(action(ears)));
  const made = await observeSnow(p);
  assert.equal(made.phase, 'ears');
  assert.ok(made.radius >= (round ? 34 : 30));
  assert.ok(Math.abs(made.radius - Math.cbrt(19 ** 3 + made.snow)) < 0.00015);
  const widths = await p
    .locator('[data-hare-sweep-width]')
    .evaluateAll((lines) =>
      lines.map((line) =>
        Number.parseFloat(window.getComputedStyle(line).strokeWidth),
      ),
    );
  assert.ok(Math.abs(widths[0] - 2 * (19 * 0.68 + 4)) < 0.01);
  assert.ok(Math.abs(widths.at(-1) - 2 * (made.radius * 0.68 + 4)) < 0.05);
  const harvested = made.harvest.split(',');
  assert.equal(new Set(harvested).size, harvested.length);
  assert.equal(
    await p.locator('[data-hare-fresh=false]').count(),
    harvested.length,
  );
  const asset = await p
    .locator('[data-hare-choice="' + ears + '"] image')
    .getAttribute('href');
  await observe?.('dressed-hare-' + round);
  await press(p.locator(action('keep')));
  return { ...made, ears, asset };
}
export const hares = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(p) {
    await p
      .locator(root + '[data-hare-phase=roll][data-hare-garden="0"]')
      .waitFor();
    const s = await observeSnow(p);
    assert.equal(s.radius, 19);
    assert.equal(s.harvest, '');
  },
  wrong: nearCollar,
  async first(p, press, observe) {
    firstHares.set(p, await makeHare(p, press, 0, observe));
    assert.equal(await p.locator(root).getAttribute('data-hare-garden'), '1');
    assert.equal((await observeSnow(p)).radius, 19);
  },
  async finish(p, press, observe) {
    const hares = [firstHares.get(p), await makeHare(p, press, 1, observe)];
    await p.locator(root + '[data-hare-phase=party]').waitFor();
    for (const [i, s] of hares.entries()) {
      await press(p.locator(action(i ? 'second' : 'first')));
      assert.equal(
        +(await p.locator(root).getAttribute('data-hare-selected')),
        i,
      );
      const guest = p.locator('[data-hare-guest="' + i + '"]');
      assert.equal(await guest.getAttribute('data-hare-source-path'), s.path);
      assert.equal(await guest.getAttribute('data-hare-collected'), s.harvest);
      assert.equal(await guest.getAttribute('data-hare-ears'), s.ears);
      assert.ok(
        Math.abs(+(await guest.getAttribute('data-hare-radius')) - s.radius) <
          0.001,
      );
      assert.ok(
        await guest
          .locator('image')
          .evaluateAll(
            (imgs, expected) =>
              imgs.some((img) => img.getAttribute('href') === expected),
            s.asset,
          ),
      );
    }
    await observe?.('both-personal-snow-hares');
  },
};
