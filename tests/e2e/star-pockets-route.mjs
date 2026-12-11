import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-pockets]';
const action = (id) => '[data-pocket-action="' + id + '"]';
const records = new WeakMap();
export function seamPoint(i, t) {
  return [
    103 + 394 * t,
    176 + (i ? -23 : 15) * (t - 0.5) + (i ? 49 : -44) * Math.sin(Math.PI * t),
  ];
}
export async function dragPocket(page, points, { cancel = false, held } = {}) {
  const field = page.locator('[data-pocket-scene]');
  await field.scrollIntoViewIfNeeded();
  const screen = await field.evaluate(
    (n, points) =>
      points.map(([x, y]) => {
        const p = new window.DOMPoint(x, y).matrixTransform(n.getScreenCTM());
        return { x: p.x, y: p.y };
      }),
    points,
  );
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const c = touch ? await page.context().newCDPSession(page) : null;
  const finger = (type, p) =>
    c.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  try {
    const [first, ...rest] = screen;
    if (c) await finger('touchStart', first);
    else {
      await page.mouse.move(first.x, first.y);
      await page.mouse.down();
    }
    for (const p of rest) {
      if (c) await finger('touchMove', p);
      else await page.mouse.move(p.x, p.y, { steps: 2 });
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
    if (c) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await page.mouse.up();
  } finally {
    if (c) await c.detach();
  }
}
async function loadPocket(page, press, i) {
  const title = await atStoryHarbour(page),
    toy = (i === 0) === title ? 'star' : 'moon';
  if (press === keyboardPress) {
    await press(page.locator(action(toy)));
    if (!title) await press(page.locator(action('spot')));
    await press(page.locator(action('put')));
  } else {
    const from = [(toy === 'star' ? 216 : 384) + 4, 321 - 7],
      t = title ? (i ? 0.37 : 0.64) : i ? 0.72 : 0.29,
      [x, y] = seamPoint(i, t);
    await dragPocket(page, [from, [from[0] + 5, from[1] - 25], [x + 4, y - 7]]);
  }
  await page.locator(root + '[data-pocket-phase="zip"]').waitFor();
  assert.equal(
    await page
      .locator('[data-pocket-stored]')
      .getAttribute('data-pocket-stored'),
    toy,
  );
}
async function catchFold(page, press, i) {
  const stop = i ? 0.66 : 0.53,
    use = (id) => press(page.locator(action(id)));
  if (press === keyboardPress) {
    for (let n = 0; n < 5; n++) await use('close');
  } else {
    const points = Array.from({ length: 10 }, (_, k) => {
      const [x, y] = seamPoint(i, k / 10);
      return [x + 4, y + 12];
    });
    await dragPocket(page, points);
  }
  const board = page.locator(root);
  assert.equal(await board.getAttribute('data-pocket-note'), 'catch');
  assert.ok(
    Math.abs(+(await board.getAttribute('data-pocket-position')) - stop) <
      0.00001,
  );
  await use('lining');
  assert.equal(await board.getAttribute('data-pocket-tucked'), 'loose');
}
async function seal(page, press, i, observe) {
  const board = page.locator(root),
    use = (id) => press(page.locator(action(id)));
  if ((await board.getAttribute('data-pocket-phase')) === 'pack') {
    await loadPocket(page, press, i);
    await catchFold(page, press, i);
  }
  await use('unzip');
  assert.equal(await board.getAttribute('data-pocket-note'), 'slack');
  await use('lining');
  assert.equal(await board.getAttribute('data-pocket-tucked'), 'up');
  for (
    let n = 0;
    n < 6 && +(await board.getAttribute('data-pocket-position')) < 1;
    n++
  )
    await use('close');
  assert.equal(await board.getAttribute('data-pocket-note'), 'closed');
  const stored = page.locator('[data-pocket-stored]');
  const saved = await stored.evaluate((p) => ({
    toy: p.dataset.pocketStored,
    at: p.dataset.at,
    inset: p.dataset.inset,
    art: p.getAttribute('href'),
    x: p.getAttribute('x'),
    y: p.getAttribute('y'),
  }));
  await observe?.('closed-pocket-' + i);
  await use('keep');
  return saved;
}
export const pockets = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(page) {
    await page
      .locator(root + '[data-pocket-phase=pack][data-pocket-page="0"]')
      .waitFor();
    assert.equal(await page.locator('[data-pocket-toy]').count(), 2);
  },
  async wrong(page, press, observe) {
    await loadPocket(page, press, 0);
    await catchFold(page, press, 0);
    await observe?.('first-zipper-caught');
  },
  async first(page, press, observe) {
    records.set(page, await seal(page, press, 0, observe));
    await page
      .locator(root + '[data-pocket-phase=pack][data-pocket-page="1"]')
      .waitFor();
    assert.equal(await page.locator('[data-pocket-toy]').count(), 1);
  },
  async finish(page, press, observe) {
    const saved = [records.get(page), await seal(page, press, 1, observe)],
      board = page.locator(root);
    assert.notEqual(saved[0].toy, saved[1].toy);
    await page
      .locator(root + '[data-pocket-phase=lookout][data-pocket-view=both]')
      .waitFor();
    for (const [i, s] of saved.entries()) {
      await press(page.locator(action(i ? 'second' : 'first')));
      assert.equal(await board.getAttribute('data-pocket-view'), String(i));
      for (let n = 0; n < 7; n++) await press(page.locator(action('unzip')));
      assert.equal(await board.getAttribute('data-pocket-position'), '0');
      const item = page.locator('[data-pocket-stored="' + s.toy + '"]');
      const actual = await item.evaluate((n) => ({
        at: n.dataset.at,
        inset: n.dataset.inset,
        art: n.getAttribute('href'),
        x: n.getAttribute('x'),
        y: n.getAttribute('y'),
      }));
      const { toy, ...expected } = s;
      assert.ok(toy);
      assert.deepEqual(actual, expected);
      await observe?.('found-keepsake-' + i);
      await press(page.locator(action('both')));
    }
    assert.equal(await page.locator('[data-pocket-case]').count(), 2);
  },
};
