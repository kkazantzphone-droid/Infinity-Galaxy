import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-castle-beach]';
const action = (name) => '[data-castle-action="' + name + '"]';
const firstTowers = new WeakMap();
async function use(page, press, name) {
  await press(page.locator(action(name)));
}
async function mix(page) {
  return page.locator(root).evaluate((b) => ({
    sand: Number(b.dataset.castleSand),
    water: Number(b.dataset.castleWater),
    packing: [...b.querySelectorAll('[data-castle-packed]')].map((e) =>
      Number(e.dataset.castlePacked),
    ),
  }));
}
function readTower(page, parent = 'front') {
  return page
    .locator('[data-castle-part="' + parent + '"] [data-castle-shape]')
    .evaluate((el) => {
      const ornament = el.querySelector('[data-castle-decoration]');
      return {
        mould: el.dataset.castleShape,
        heights: el.dataset.castleHeights.split(',').map(Number),
        retained: Number(el.dataset.castleRetained),
        paths: [...el.querySelectorAll('path')].map((path) =>
          path.getAttribute('d'),
        ),
        decoration: ornament?.dataset.castleDecoration,
        uv: ornament?.dataset.castleUv,
        image: ornament?.getAttribute('href'),
      };
    });
}
export async function dragBeachTool(
  page,
  from,
  to,
  { held, cancel = false } = {},
) {
  const scene = page.locator('[data-castle-scene]');
  await scene.scrollIntoViewIfNeeded();
  const { start, end, touch } = await scene.evaluate(
    (svg, pair) => {
      const [start, end] = pair.map(([x, y]) => {
        const p = new window.DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
        return { x: p.x, y: p.y };
      });
      return { start, end, touch: navigator.maxTouchPoints > 0 };
    },
    [from, to],
  );
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  const send = (type, point) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: point ? [point] : [],
    });
  try {
    if (cdp) await send('touchStart', start);
    else {
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
    }
    for (let i = 1; i <= 8; i++) {
      const x = start.x + ((end.x - start.x) * i) / 8,
        y = start.y + ((end.y - start.y) * i) / 8;
      if (cdp) await send('touchMove', { x, y });
      else await page.mouse.move(x, y);
    }
    if (held) await held();
    if (cdp) await send(cancel ? 'touchCancel' : 'touchEnd');
    else await page.mouse.up();
  } finally {
    if (cdp) await cdp.detach();
  }
}
async function castTower(page, press, { mould, decoration, sand, water }) {
  await use(page, press, mould);
  for (let n = 36; n < sand; n += 18) await use(page, press, 'scoop');
  for (let n = 0; n < water; n += 3) await use(page, press, 'sprinkle');
  if (press === keyboardPress) {
    for (let n = 0; n < 3; n++) await use(page, press, 'pat');
  } else {
    for (const [x, y] of [
      [307, 183],
      [348, 172],
      [397, 189],
    ])
      await dragBeachTool(page, [350, 117], [x, y]);
  }
  const material = await mix(page);
  assert.equal(material.sand, sand);
  assert.equal(material.water, water);
  assert.ok(material.packing.every((p) => p > 0.45));
  await use(page, press, 'flip');
  if (press === keyboardPress) await use(page, press, 'lift');
  else await dragBeachTool(page, [329, 235], [329, 175]);
  const t = await readTower(page);
  assert.equal(t.mould, mould);
  const moisture = water / sand;
  const adhesion = Math.min(1, moisture / 0.105, (0.26 - moisture) / 0.155);
  for (const [i, p] of material.packing.entries()) {
    const expected = (sand / 90) * (0.12 + 0.88 * adhesion * (0.25 + 0.75 * p));
    assert.ok(Math.abs(t.heights[i] - expected) < 0.0001);
  }
  assert.ok(Math.min(...t.heights) >= 0.36);
  if (press === keyboardPress) await use(page, press, decoration);
  else
    await dragBeachTool(
      page,
      [decoration === 'shell' ? 233 : 413, 335],
      [mould === 'round' ? 299 : 350, 278 - t.retained * 124 * 0.47],
    );
  const complete = await readTower(page);
  assert.equal(complete.decoration, decoration);
  assert.ok(complete.image?.length > 0);
  await use(page, press, 'keep');
  return complete;
}
export const castle = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page.locator(root + '[data-castle-phase="fill"]').waitFor();
    assert.deepEqual(await mix(page), {
      sand: 36,
      water: 0,
      packing: [0, 0, 0],
    });
  },
  async wrong(page, press, observe) {
    await use(page, press, 'flip');
    await use(page, press, 'lift');
    let tower = await readTower(page);
    assert.deepEqual(tower.heights, [0.048, 0.048, 0.048]);
    assert.ok((await page.locator('circle[data-castle-loose]').count()) > 10);
    assert.equal(await page.locator('[data-castle-puddle]').count(), 0);
    assert.equal(await page.locator(action('keep')).count(), 0);
    await observe?.('dry-sand-collapsed');
    await use(page, press, 'remix');
    for (let i = 0; i < 3; i++) await use(page, press, 'sprinkle');
    await use(page, press, 'pat');
    await use(page, press, 'flip');
    await use(page, press, 'lift');
    tower = await readTower(page);
    assert.equal(
      await page.locator(root).getAttribute('data-castle-note'),
      'wet',
    );
    assert.ok(Math.max(...tower.heights) < 0.13);
    assert.equal(await page.locator('circle[data-castle-loose]').count(), 0);
    assert.ok(await page.locator('[data-castle-puddle] ellipse').isVisible());
    await use(page, press, 'remix');
    assert.deepEqual(await mix(page), {
      sand: 36,
      water: 9,
      packing: [0, 0, 0],
    });
    for (let i = 0; i < 3; i++) await use(page, press, 'drain');
  },
  async first(page, press, observe) {
    const harbour = await atStoryHarbour(page);
    const tower = await castTower(page, press, {
      mould: harbour ? 'round' : 'fort',
      decoration: harbour ? 'shell' : 'star',
      sand: 72,
      water: 9,
    });
    firstTowers.set(page, tower);
    assert.equal(
      await page.locator(root).getAttribute('data-castle-files'),
      '1',
    );
    await observe?.('first-personal-sandcastle');
  },
  async finish(page, press, observe) {
    const first = firstTowers.get(page);
    assert.ok(first);
    const second = await castTower(page, press, {
      mould: first.mould === 'round' ? 'fort' : 'round',
      decoration: first.decoration === 'shell' ? 'star' : 'shell',
      sand: 90,
      water: 9,
    });
    await page.locator(root + '[data-castle-phase="village"]').waitFor();
    for (const [i, name] of ['first', 'second'].entries()) {
      await use(page, press, name);
      assert.equal(
        await page.locator(root).getAttribute('data-castle-view'),
        String(i),
      );
      assert.deepEqual(await readTower(page, name), i === 0 ? first : second);
    }
    await observe?.('both-original-shapes-and-ornaments');
  },
};
