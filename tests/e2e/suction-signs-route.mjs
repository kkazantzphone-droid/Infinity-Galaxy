import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-suction-root]';
const action = (name) => '[data-suction-action="' + name + '"]';
const use = (page, press, name) => press(page.locator(action(name)));
const phase = (page, name) =>
  page.locator(root + '[data-phase="' + name + '"]').waitFor();
const firstSign = new WeakMap();

async function dragGrip(page, part, dx, dy) {
  const field = page.locator('[data-suction-field]');
  const handle = field.locator('[data-suction-grip="' + part + '"]');
  await handle.scrollIntoViewIfNeeded();
  const { start, end } = await handle.evaluate(
    (grip, travel) => {
      const b = grip.getBoundingClientRect();
      const field = grip.closest('[data-suction-field]');
      const start = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
      const m = field.getScreenCTM();
      const end = {
        x: start.x + travel[0] * m.a,
        y: start.y + travel[1] * m.d,
      };
      return { start, end };
    },
    [dx, dy],
  );
  if (await page.evaluate(() => window.navigator.maxTouchPoints > 0)) {
    const session = await page.context().newCDPSession(page);
    try {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [start],
      });
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [end],
      });
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await session.detach();
    }
  } else {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 4 });
    await page.mouse.up();
  }
}

async function tilePose(scope, id) {
  return scope.locator('[data-suction-tile="' + id + '"]').evaluate((g) => {
    return [Number(g.dataset.x), Number(g.dataset.y)];
  });
}

async function makeSign(page, press, first, observe) {
  const harbour = await atStoryHarbour(page);
  const sign = first === harbour ? 'ferry' : 'orchard';
  const tiles =
    sign === 'ferry'
      ? harbour
        ? ['duck', 'sun']
        : ['sun', 'duck']
      : harbour
        ? ['leaf', 'apple']
        : ['apple', 'leaf'];
  await use(page, press, sign);
  const field = page.locator('[data-suction-field]');
  const saved = [];
  for (const [index, id] of tiles.entries()) {
    await use(page, press, 'tile-' + id);
    const source = await tilePose(field, id);
    const direct = index === 0 && press !== keyboardPress;
    if (direct) await dragGrip(page, 'handle', 0, 21);
    else await use(page, press, 'pickup');
    await phase(page, 'carry');
    if (direct) {
      const target = harbour ? [335, 144] : [348, 158];
      await dragGrip(
        page,
        'handle',
        target[0] - source[0],
        target[1] - source[1],
      );
    } else {
      await use(page, press, 'target');
      await use(page, press, index === 0 ? 'left' : 'right');
      if (!harbour) await use(page, press, 'down');
    }
    const placed = await tilePose(field, id);
    assert.notDeepEqual(placed, source);
    if (direct) await dragGrip(page, 'tab', 18, 0);
    else await use(page, press, 'peel');
    await phase(page, 'aim');
    assert.deepEqual(await tilePose(field, id), placed);
    saved.push({ id, placed });
  }
  for (const tile of saved)
    tile.layer = await field
      .locator('[data-suction-tile="' + tile.id + '"]')
      .getAttribute('data-layer');
  await observe?.(sign + '-personal-tiles');
  await use(page, press, 'keep');
  return { sign, saved };
}

export const suctionSigns = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(page) {
    await phase(page, 'aim');
    assert.equal(
      await page.locator('[data-suction-field] [data-suction-tile]').count(),
      4,
    );
    assert.ok(await page.locator(action('keep')).isVisible());
  },
  async wrong(page, press) {
    await use(page, press, 'keep');
    assert.equal(
      await page.locator(root).getAttribute('data-suction-result'),
      'need',
    );
    await use(page, press, 'tile-duck');
    const field = page.locator('[data-suction-field]'),
      before = await tilePose(field, 'duck');
    await use(page, press, 'right');
    await use(page, press, 'right');
    await use(page, press, 'pickup');
    await phase(page, 'aim');
    assert.equal(
      await page.locator(root).getAttribute('data-suction-result'),
      'leak',
    );
    assert.deepEqual(await tilePose(field, 'duck'), before);
    await use(page, press, 'tile-duck');
    if (press !== keyboardPress) {
      await dragGrip(page, 'handle', 0, 3.5);
    } else await use(page, press, 'light');
    await phase(page, 'aim');
    assert.equal(
      await page.locator(root).getAttribute('data-suction-result'),
      'weak',
    );
    assert.deepEqual(await tilePose(field, 'duck'), before);
  },
  async first(page, press, observe) {
    firstSign.set(page, await makeSign(page, press, true, observe));
  },
  async finish(page, press, observe) {
    const signs = [
      firstSign.get(page),
      await makeSign(page, press, false, observe),
    ];
    await phase(page, 'ready');
    await use(page, press, 'show');
    await phase(page, 'fair');
    for (const { sign, saved } of signs) {
      const mount = page.locator('[data-suction-sign="' + sign + '"]');
      for (const { id, placed, layer } of saved) {
        assert.deepEqual(await tilePose(mount, id), placed);
        assert.equal(
          await mount
            .locator('[data-suction-tile="' + id + '"]')
            .getAttribute('data-layer'),
          layer,
        );
      }
      await use(page, press, sign);
      assert.equal(await page.locator('[data-suction-sign]').count(), 1);
      for (const { id, placed } of saved)
        assert.deepEqual(await tilePose(mount, id), placed);
      await use(page, press, 'both');
    }
    await observe?.('two-personal-signs');
  },
};
