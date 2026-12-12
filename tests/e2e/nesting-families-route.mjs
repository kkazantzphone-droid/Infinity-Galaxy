import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-nest-root]';
const action = (name) => '[data-nest-action="' + name + '"]';
const use = (page, press, name) => press(page.locator(action(name)));
const phase = (page, name) =>
  page.locator(root + '[data-phase="' + name + '"]').waitFor();
const memory = new WeakMap();

async function part(page, name) {
  return page.locator('[data-nest-part="' + name + '"]').evaluate((e) => ({
    x: Number(e.dataset.x),
    y: Number(e.dataset.y),
    angle: Number(e.dataset.angle),
  }));
}

async function carry(page, name, positions) {
  const field = page.locator('[data-nest-field]');
  const grip = field.locator('[data-nest-grip="' + name + '"]');
  await grip.scrollIntoViewIfNeeded();
  const object = await part(page, name);
  const points = await grip.evaluate(
    (el, { object, positions }) => {
      const b = el.getBoundingClientRect();
      const first = {
        x: b.left + b.width / 2 + 2,
        y: b.top + b.height / 2 - 1,
      };
      const m = el.closest('[data-nest-field]').getScreenCTM();
      return [
        first,
        ...positions.map(([x, y]) => ({
          x: first.x + (x - object.x) * m.a + (y - object.y) * m.c,
          y: first.y + (x - object.x) * m.b + (y - object.y) * m.d,
        })),
      ];
    },
    { object, positions },
  );
  const touch = await page.evaluate(() => window.navigator.maxTouchPoints > 0);
  const session = touch ? await page.context().newCDPSession(page) : null;
  try {
    if (session)
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [points[0]],
      });
    else {
      await page.mouse.move(points[0].x, points[0].y);
      await page.mouse.down();
    }
    for (const point of points.slice(1)) {
      if (session)
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [point],
        });
      else await page.mouse.move(point.x, point.y, { steps: 3 });
    }
    if (session)
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    else await page.mouse.up();
  } finally {
    if (session) await session.detach();
  }
}

async function openCap(page, press) {
  if (press === keyboardPress) await use(page, press, 'lift');
  else
    await carry(page, 'cap', [
      [374, 151],
      [508, 150],
    ]);
  await phase(page, 'fit');
}

async function chooseFamily(page, press, first) {
  const harbour = await atStoryHarbour(page);
  const family = first === harbour ? 'owl' : 'fox';
  if ((await page.locator(root).getAttribute('data-family')) !== family)
    await use(page, press, family);
  const charm =
    family === 'owl' ? (harbour ? 'heart' : 'star') : harbour ? 'star' : 'leaf';
  if ((await page.locator(root).getAttribute('data-phase')) === 'lift')
    await use(page, press, charm);
  return { family, harbour, charm };
}

async function makeFamily(page, press, first, observe) {
  const { family, harbour, charm } = await chooseFamily(page, press, first);
  const layers = [];
  for (const level of [1, 2]) {
    if ((await page.locator(root).getAttribute('data-phase')) === 'lift')
      await openCap(page, press);
    await phase(page, 'fit');
    const floor = level === 1 ? 282 : 307;
    const offset = harbour === (level === 1) ? 8 : -8;
    if (press === keyboardPress) {
      await use(page, press, 'above');
      await use(page, press, offset > 0 ? 'right' : 'left');
      await use(page, press, 'insert');
    } else {
      const current = await part(page, 'toy');
      await carry(page, 'toy', [
        [current.x, 216],
        [374 + offset, 216],
        [374 + offset, floor + 12],
      ]);
    }
    await phase(page, 'align');
    const inner = await part(page, 'toy');
    assert.ok(Math.abs(inner.x - 374 - offset) < 1);
    assert.ok(Math.abs(inner.y - floor) < 0.1);
    await use(page, press, 'close');
    await phase(page, 'align');
    assert.equal(await page.locator(root).getAttribute('data-result'), 'turn');
    const target = harbour === (level === 1) ? 180 : 0;
    for (let n = 0; n < 6; n++) {
      const yaw = (await part(page, 'cap')).angle;
      const delta = ((target - yaw + 540) % 360) - 180;
      if (Math.abs(delta) < 1) break;
      await use(page, press, delta < 0 ? 'turn-left' : 'turn-right');
      if ((await page.locator(root).getAttribute('data-phase')) === 'closed')
        break;
    }
    if ((await page.locator(root).getAttribute('data-phase')) === 'align')
      await use(page, press, 'close');
    await phase(page, 'closed');
    layers.push({
      offset: inner.x - 374,
      depth: inner.y - 240,
      angle: (await part(page, 'cap')).angle,
    });
    await observe?.(family + '-nested-' + level);
    await use(page, press, level === 1 ? 'next' : 'keep');
  }
  return { family, charm, layers };
}

export const nestingFamilies = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(page) {
    await phase(page, 'lift');
    assert.equal(await page.locator(root).getAttribute('data-level'), '1');
  },
  async wrong(page, press, observe) {
    await chooseFamily(page, press, true);
    await openCap(page, press);
    await use(page, press, 'above');
    for (let i = 0; i < 4; i++) await use(page, press, 'right');
    await use(page, press, 'insert');
    await phase(page, 'fit');
    const caught = await part(page, 'toy');
    assert.ok(caught.y >= 239 && caught.y < 243);
    assert.ok(Math.abs(caught.x - 406) < 1);
    await observe?.('small-toy-caught-on-real-rim');
  },
  async first(page, press, observe) {
    memory.set(page, await makeFamily(page, press, true, observe));
  },
  async finish(page, press, observe) {
    const saved = [
      memory.get(page),
      await makeFamily(page, press, false, observe),
    ];
    await phase(page, 'ready');
    await use(page, press, 'show');
    await phase(page, 'fair');
    for (const entry of saved) {
      const display = page.locator(
        '[data-nest-display="' + entry.family + '"]',
      );
      await display.waitFor();
      assert.equal(await display.getAttribute('data-charm'), entry.charm);
      for (const [i, layer] of entry.layers.entries()) {
        const kept = display.locator('[data-nest-layer="' + (i + 1) + '"]');
        assert.ok(
          Math.abs(
            Number(await kept.getAttribute('data-offset')) - layer.offset,
          ) < 0.02,
        );
        assert.equal(
          Number(await kept.getAttribute('data-depth')),
          layer.depth,
        );
        assert.equal(
          Number(await kept.getAttribute('data-angle')),
          layer.angle,
        );
      }
      await use(page, press, entry.family);
      for (let depth = 1; depth <= 4; depth++) {
        await use(page, press, 'open');
        assert.equal(await display.getAttribute('data-open'), String(depth));
      }
      assert.equal(
        await display
          .locator('[data-nest-charm="' + entry.charm + '"]')
          .count(),
        1,
      );
      await observe?.(entry.family + '-family-unpacked');
      await use(page, press, 'shut');
      assert.equal(await display.getAttribute('data-open'), '3');
      await use(page, press, 'both');
    }
    await observe?.('both-complete-families');
  },
};
