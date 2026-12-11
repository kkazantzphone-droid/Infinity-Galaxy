import { tabBudget } from './story-keyboard.mjs';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

const root = '[data-pinecone-alley]';
const action = (page, name) => page.locator(`[data-pine-action="${name}"]`);
const phase = (page, name) =>
  page.locator(`${root}[data-pine-phase="${name}"]`).waitFor();
const lane = (page) => page.locator('[data-pine-lane]');
const pin = (page, index) => page.locator(`[data-pine-pin="${index}"]`);
const touch = (page) =>
  page.evaluate(() => globalThis.navigator.maxTouchPoints > 0);
const centers = [
  [236, 140],
  [290, 179],
  [290, 105],
  [353, 159],
  [418, 123],
];
const clients = new WeakMap();
async function keyboardPress(button) {
  const limit = await tabBudget(button.page());
  for (let i = 0; i < limit; i++) {
    if (await button.evaluate((el) => el === el.ownerDocument.activeElement)) {
      await button.page().keyboard.press('Space');
      return;
    }
    await button.page().keyboard.press('Tab', { delay: 25 });
  }
  assert.fail('Tab could not reach ' + button);
}
function aimedEnd(x, y) {
  return 322 + ((x - 322) * 259) / (344 - y);
}
async function choose(page, press, point) {
  const [x, y] = point;
  const expected = aimedEnd(x, y);
  if (press === keyboardPress) {
    for (let i = 0; i < 40; i++) {
      const current = Number(
        await page.locator(root).getAttribute('data-pine-aim'),
      );
      if (Math.abs(expected - current) <= 6) break;
      await lane(page).press(expected < current ? 'ArrowLeft' : 'ArrowRight');
    }
  } else {
    await lane(page).scrollIntoViewIfNeeded();
    const positions = await page.locator('[data-pine-track]').evaluate(
      (svg, { x, y }) => {
        function project(x, y) {
          const point = svg.createSVGPoint();
          point.x = x;
          point.y = y;
          const p = point.matrixTransform(svg.getScreenCTM());
          return { x: p.x, y: p.y };
        }
        return { from: project(322, 260), to: project(x, y) };
      },
      { x, y },
    );
    if (await touch(page)) {
      if (!clients.has(page))
        clients.set(page, await page.context().newCDPSession(page));
      const client = clients.get(page);
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [positions.from],
      });
      for (let i = 1; i <= 5; i++) {
        const x =
          positions.from.x + ((positions.to.x - positions.from.x) * i) / 5;
        const y =
          positions.from.y + ((positions.to.y - positions.from.y) * i) / 5;
        await client.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x, y }],
        });
        await sleep(20);
      }
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } else {
      await page.mouse.click(positions.to.x, positions.to.y);
    }
  }
  const guide = await page
    .locator('[data-pine-guide]')
    .evaluate((line) =>
      [line.x1, line.y1, line.x2, line.y2].map((n) => n.baseVal.value),
    );
  assert.equal(guide[0], 322);
  assert.equal(guide[1], 344);
  assert.equal(guide[3], 85);
  assert.ok(
    Math.abs(guide[2] - expected) <= (press === keyboardPress ? 6.1 : 2),
    'Guide should point through the selected region.',
  );
  return guide;
}
async function pins(page) {
  return page.locator('[data-pine-pin]').evaluateAll((els) =>
    els
      .map((el) => {
        const sprite = el.querySelector('[data-pine-sprite]');
        return {
          id: Number(el.dataset.pinePin),
          fallen: el.dataset.pineDown === 'true',
          pose: sprite.closest('[data-pine-fallen]') ? 'fallen' : 'standing',
          crop: sprite.getAttribute('viewBox'),
        };
      })
      .sort((a, b) => a.id - b.id),
  );
}
async function observeRoll(page) {
  return page.locator('[data-pine-track]').evaluate(async (svg) => {
    const board = svg.closest('[data-pinecone-alley]');
    const samples = [];
    const tipStarts = new Map();
    const start = globalThis.performance.now();
    while (globalThis.performance.now() - start < 10000) {
      await new Promise((resolve) => globalThis.requestAnimationFrame(resolve));
      const state = board.dataset.pinePhase;
      if (state !== 'rolling' && !samples.length) continue;
      const ball = svg.querySelector('[data-pine-ball]');
      const p = svg
        .createSVGPoint()
        .matrixTransform(ball.getScreenCTM())
        .matrixTransform(svg.getScreenCTM().inverse());
      const last = samples.at(-1);
      for (const cone of svg.querySelectorAll('[data-pine-standing]')) {
        const id = Number(cone.parentElement.dataset.pinePin);
        const matrix = cone.transform.baseVal.consolidate().matrix;
        if (
          Math.abs(Math.atan2(matrix.b, matrix.a)) > 0.02 &&
          !tipStarts.has(id)
        )
          tipStarts.set(id, { id, x: p.x, y: p.y });
      }
      if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 0.1)
        samples.push({ x: p.x, y: p.y });
      if (state !== 'rolling')
        return { travel: samples, tipStarts: [...tipStarts.values()] };
    }
    throw new Error('The roll did not complete on screen.');
  });
}
export async function rollPinecones(page, press, point, hits) {
  const guide = await choose(page, press, point);
  const before = await pins(page);
  const old = before.filter((item) => item.fallen).map((item) => item.id);
  const expected = [...old, ...hits].sort((a, b) => a - b);
  const dx = guide[2] - guide[0],
    dy = guide[3] - guide[1];
  for (const id of hits) {
    const [x, y] = centers[id];
    const distance =
      Math.abs(dx * (guide[1] - y) - (guide[0] - x) * dy) / Math.hypot(dx, dy);
    assert.ok(
      distance < 17,
      'The drawn aim line must pass through each planned pin.',
    );
  }
  const [{ travel, tipStarts }] = await Promise.all([
    observeRoll(page),
    press(action(page, 'roll')),
  ]);
  assert.ok(travel.length >= 2, 'The chestnut should move along the lane.');
  for (const sample of travel) {
    const distance =
      Math.abs(dx * (guide[1] - sample.y) - (guide[0] - sample.x) * dy) /
      Math.hypot(dx, dy);
    assert.ok(
      distance < 2,
      'The chestnut should travel along the drawn aim line.',
    );
  }
  assert.ok(
    travel[0].y - travel.at(-1).y > 140,
    'The rolling chestnut should reach the far end.',
  );
  await phase(page, expected.length === 5 ? 'ready' : 'result');
  assert.equal(
    Number(await page.locator(root).getAttribute('data-pine-count')),
    expected.length,
  );
  assert.equal(
    await page.locator(root).getAttribute('data-pine-result'),
    hits.length ? 'hit' : 'miss',
  );
  const after = await pins(page);
  assert.deepEqual(
    after.filter((item) => item.fallen).map((item) => item.id),
    expected,
  );
  for (const item of after) {
    if (hits.includes(item.id)) {
      assert.equal(item.pose, 'fallen');
      assert.notEqual(
        item.crop,
        before[item.id].crop,
        'A hit should display the fallen pinecone artwork.',
      );
    } else assert.deepEqual(item, before[item.id]);
  }
  if (travel.length > 10) {
    assert.deepEqual(
      tipStarts.map((s) => s.id),
      hits,
    );
    for (const contact of tipStarts) {
      const [x, y] = centers[contact.id];
      assert.ok(
        Math.hypot(contact.x - x, contact.y - y) < 30,
        'The standing pinecone should start tilting when the nut reaches it.',
      );
    }
  }
  return { guide, before, after, travel, tipStarts };
}
const reverse = async (page, press) => press === keyboardPress || touch(page);
export const pinecones = {
  root,
  home: '[data-pine-action="home"]',
  replay: '[data-pine-action="replay"]',
  keyboardPress,
  async start(page) {
    await phase(page, 'aim');
    await page.locator('[data-pine-art]').evaluate((img) => img.decode());
    assert.equal(
      Number(await page.locator(root).getAttribute('data-pine-count')),
      0,
    );
    for (let i = 0; i < 5; i++) {
      const p = pin(page, i);
      assert.equal(await p.getAttribute('data-pine-down'), 'false');
      assert.deepEqual(
        [
          Number(await p.getAttribute('data-pine-x')),
          Number(await p.getAttribute('data-pine-y')),
        ],
        centers[i],
      );
      await p.locator('[data-pine-sprite]').waitFor();
    }
  },
  async wrong(page, press) {
    await rollPinecones(page, press, [135, 85], []);
  },
  async first(page, press) {
    if (await reverse(page, press))
      await rollPinecones(page, press, centers[4], [4]);
    else await rollPinecones(page, press, [280, 85], [1, 2]);
  },
  async finish(page, press) {
    await rollPinecones(page, press, [525, 85], []);
    if (await reverse(page, press)) {
      await rollPinecones(page, press, centers[3], [3]);
      await rollPinecones(page, press, [280, 85], [1, 2]);
      await rollPinecones(page, press, centers[0], [0]);
    } else {
      await rollPinecones(page, press, centers[0], [0]);
      await rollPinecones(page, press, centers[3], [3]);
      await rollPinecones(page, press, centers[4], [4]);
    }
    const art = page.locator('[data-pine-art]');
    if (press === keyboardPress) {
      assert.ok(
        await action(page, 'bell').evaluate(
          (el) =>
            el === el.ownerDocument.activeElement &&
            el.matches(':focus-visible'),
        ),
      );
    }
    const alley = await art.getAttribute('src');
    await press(action(page, 'bell'));
    await phase(page, 'festival');
    await art.evaluate((img) => img.decode());
    assert.ok((await art.getAttribute('src')) !== alley);
    await action(page, 'replay').waitFor();
  },
};
