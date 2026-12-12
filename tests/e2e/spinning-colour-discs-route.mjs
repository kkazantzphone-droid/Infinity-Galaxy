import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-disc-root]';
const action = (id) => '[data-disc-action="' + id + '"]';
const use = (page, press, id) => press(page.locator(action(id)));
const records = new WeakMap();
const turn = Math.PI * 2;

async function read(page) {
  return page.locator(root).evaluate((el) => ({
    project: el.dataset.project,
    phase: el.dataset.phase,
    fraction: +el.dataset.fraction,
    pair: +el.dataset.pair,
    mix: +el.dataset.mix,
    sample: el.dataset.sample,
    omega: +el.dataset.omega,
  }));
}

async function turnGrip(page, grip, angle, cancel = false) {
  const field = page.locator(root + ' [data-disc-field]').first();
  await field.scrollIntoViewIfNeeded();
  const path = await field.evaluate(
    (el, input) => {
      const handle = el.querySelector('[data-disc-grip="' + input.grip + '"]');
      const pivot = { x: 310, y: 193 };
      const x = handle.cx.baseVal.value - pivot.x;
      const y = handle.cy.baseVal.value - pivot.y;
      const points = Math.max(3, Math.ceil(Math.abs(input.angle) / 0.3));
      return Array.from({ length: points + 1 }, (_, i) => {
        const a = (i * input.angle) / points;
        const pt = new window.DOMPoint(
          pivot.x + x * Math.cos(a) - y * Math.sin(a) + 3,
          pivot.y + x * Math.sin(a) + y * Math.cos(a) - 2,
        ).matrixTransform(el.getScreenCTM());
        return { x: pt.x, y: pt.y };
      });
    },
    { grip, angle },
  );
  const touch = await page.evaluate(() => window.navigator.maxTouchPoints > 0);
  const session = touch ? await page.context().newCDPSession(page) : null;
  try {
    if (session)
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [path[0]],
      });
    else {
      await page.mouse.move(path[0].x, path[0].y);
      await page.mouse.down();
    }
    for (const point of path.slice(1)) {
      if (session)
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [point],
        });
      else await page.mouse.move(point.x, point.y);
    }
    if (session)
      await session.send('Input.dispatchTouchEvent', {
        type: cancel ? 'touchCancel' : 'touchEnd',
        touchPoints: [],
      });
    else await page.mouse.up();
  } finally {
    if (session) await session.detach();
  }
}

async function makeBadge(page, press, first, observe) {
  const harbour = await atStoryHarbour(page);
  const fox = harbour === first;
  const project = fox ? 'fox' : 'moth';
  if ((await read(page)).project !== project)
    await press(page.locator('[data-disc-project="' + project + '"]'));
  const pair = harbour ? 0 : 1;
  if ((await read(page)).pair !== pair) await use(page, press, 'pair');
  const fraction = fox ? (pair ? 0.72 : 0.67) : pair ? 0.17 : 0.22;
  const initial = await read(page);
  if (press === keyboardPress) {
    const delta = Math.round((fraction - initial.fraction) / 0.05);
    for (let i = 0; i < Math.abs(delta); i++)
      await use(page, press, delta < 0 ? 'less' : 'more');
    await use(page, press, 'spin');
  } else {
    await turnGrip(page, 'seam', turn * (fraction - initial.fraction));
    assert.ok(Math.abs((await read(page)).fraction - fraction) < 0.012);
    const direction = fox ? 1 : -1;
    await turnGrip(page, 'drive', 0.62 * direction);
    assert.equal((await read(page)).sample, 'none');
    const handle = page.locator(root + ' [data-disc-grip="drive"]');
    assert.ok(
      await handle.evaluate((el) => {
        const pt = new window.DOMPoint(
          el.cx.baseVal.value,
          el.cy.baseVal.value,
        ).matrixTransform(el.getScreenCTM());
        return (
          el.ownerDocument
            .elementFromPoint(pt.x, pt.y)
            ?.closest('[data-disc-grip]') === el
        );
      }),
    );
    await turnGrip(page, 'drive', 1.22 * direction);
  }
  const sample = await read(page);
  assert.equal(sample.sample, 'match');
  assert.ok(Math.abs(sample.mix - (fox ? 0.62 : 0.28)) <= 0.046);
  await use(page, press, 'brake');
  assert.equal((await read(page)).sample, 'match');
  await observe?.(project + '-sampled-colour');
  if (press === keyboardPress) await use(page, press, 'keep');
  else {
    const lastNarrow =
      !first &&
      (await page.evaluate(() => window.navigator.maxTouchPoints > 0));
    const previous = page.viewportSize();
    if (lastNarrow && previous)
      await page.setViewportSize({ width: 320, height: previous.height });
    try {
      await press(page.locator(root + ' [data-disc-grip="badge"]'));
      if (!first) {
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(resolve),
              ),
            ),
        );
        assert.equal((await read(page)).phase, 'fair');
        assert.equal(
          await page.locator(root).getAttribute('data-disc-loupe'),
          null,
        );
      }
    } finally {
      if (lastNarrow && previous) await page.setViewportSize(previous);
    }
  }
  return sample;
}

export const colourDiscs = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page.locator(root).waitFor();
    const s = await read(page);
    assert.equal(s.phase, 'edit');
    assert.equal(s.fraction, 0.12);
  },
  async wrong(page, press, observe) {
    await use(page, press, 'spin');
    assert.equal((await read(page)).sample, 'wrong');
    await use(page, press, 'brake');
    await use(page, press, 'keep');
    const s = await read(page);
    assert.equal(s.phase, 'edit');
    assert.equal(s.omega, 0);
    if (
      press !== keyboardPress &&
      (await page.evaluate(() => window.navigator.maxTouchPoints > 0))
    ) {
      await turnGrip(page, 'seam', 0.77, true);
      assert.deepEqual(await read(page), s);
    }
    await use(page, press, 'more');
    assert.equal((await read(page)).sample, 'none');
    await use(page, press, 'less');
    await observe?.('first-unequal-mix');
  },
  async first(page, press, observe) {
    records.set(page, await makeBadge(page, press, true, observe));
  },
  async finish(page, press, observe) {
    const saved = [
      records.get(page),
      await makeBadge(page, press, false, observe),
    ];
    await page.locator(root + '[data-phase="fair"]').waitFor();
    for (const s of saved) {
      const card = page.locator('[data-disc-kept="' + s.project + '"]');
      const stored = await card.evaluate((el) => ({
        fraction: +el.dataset.fraction,
        pair: +el.dataset.pair,
        mix: +el.dataset.mix,
      }));
      assert.equal(stored.pair, s.pair);
      assert.ok(Math.abs(stored.fraction - s.fraction) < 0.002);
      assert.ok(Math.abs(stored.mix - s.mix) < 0.002);
      await press(card);
      await use(page, press, 'brake');
      await use(page, press, 'more');
      assert.equal((await read(page)).sample, 'none');
      await use(page, press, 'restore');
      assert.ok(Math.abs((await read(page)).fraction - s.fraction) < 0.002);
      await observe?.(s.project + '-own-disc');
      await use(page, press, 'both');
    }
  },
};
