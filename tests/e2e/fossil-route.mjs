import { tabBudget } from './story-keyboard.mjs';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

const beach = (page) => page.locator('[data-fossil-beach]');
const scene = (page) => beach(page).locator('[data-fossil-scene]');
export const fossilAction = (page, action) =>
  beach(page).locator(`[data-fossil-action="${action}"]`);
const proofPath = (page) =>
  beach(page).locator('[data-fossil-footprint]').first().getAttribute('d');
const credit = async (page, name) =>
  Number(await beach(page).getAttribute('data-fossil-' + name));
const found = async (page) =>
  (await beach(page).getAttribute('data-fossil-found'))
    .split(',')
    .filter(Boolean);

// Percentages in the shipped painting. The ammonite's spiral is on the left,
// the fern runs from bottom left to top right, and the blue pebble is bare.
const rows = {
  ammonite: { left: 14, right: 44, heights: [42, 29, 54, 64] },
  fern: { left: 58, right: 87, heights: [45, 33, 57, 65] },
};
const pebble = [50.5, 89.5];

export async function activate(control, input) {
  if (input === 'touch') return control.tap();
  if (input === 'mouse') return control.click();
  const limit = await tabBudget(control.page());
  for (let step = 0; step < limit; step++) {
    if (await control.evaluate((el) => el === document.activeElement)) {
      return control.page().keyboard.press('Enter');
    }
    await control.page().keyboard.press('Tab');
  }
  assert.fail('Tab did not reach ' + control);
}

async function dab(page, x, y) {
  const field = scene(page);
  for (const [axis, target, step, back, ahead] of [
    ['x', x, 6, 'ArrowLeft', 'ArrowRight'],
    ['y', y, 8, 'ArrowUp', 'ArrowDown'],
  ]) {
    for (let n = 0; n < 20; n++) {
      const current = Number(
        await beach(page).getAttribute('data-fossil-' + axis),
      );
      if (Math.abs(current - target) <= step / 2) break;
      await field.press(current < target ? ahead : back);
    }
  }
  await field.press('Space');
}

const touchClients = new WeakMap();
async function stroke(page, input, from, to = from) {
  if (input === 'keyboard') {
    const steps = Math.ceil(Math.abs(to[0] - from[0]) / 6);
    await dab(page, ...from);
    for (let i = 1; i <= steps; i++) {
      await dab(page, from[0] + ((to[0] - from[0]) * i) / steps, to[1]);
    }
    return;
  }
  const field = scene(page);
  await field.scrollIntoViewIfNeeded();
  const box = await field.boundingBox();
  assert.ok(box?.width && box.height);
  const point = ([x, y]) => ({
    x: box.x + (box.width * x) / 100,
    y: box.y + (box.height * y) / 100,
  });
  const start = point(from);
  const end = point(to);
  if (input === 'mouse') {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 8 });
    await page.mouse.up();
    return;
  }
  if (!touchClients.has(page)) {
    touchClients.set(page, await page.context().newCDPSession(page));
  }
  const client = touchClients.get(page);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [start],
  });
  for (let i = 1; i <= 8; i++) {
    await sleep(16);
    const fraction = Math.sin((i * Math.PI) / 16);
    const x = start.x + (end.x - start.x) * fraction;
    const y = start.y + (end.y - start.y) * fraction;
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x, y }],
    });
  }
  // Lift a resting brush. Chromium can interpret an instant lift from a fast
  // drag as a fling and consume the next tap to stop it.
  await sleep(120);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
}

export async function freshBeach(page) {
  await beach(page)
    .locator('[data-fossil-art]')
    .evaluate((img) => img.decode());
  assert.deepEqual(await found(page), []);
  assert.equal(await credit(page, 'ammonite'), 0);
  assert.equal(await credit(page, 'fern'), 0);
  assert.equal(
    await beach(page).locator('[data-fossil-sand]:visible').count(),
    2,
  );
  assert.ok(
    await beach(page)
      .locator('[data-fossil-footprint]')
      .evaluate((path) => {
        const mask = path.closest('mask');
        const sand = path.ownerSVGElement.querySelector('[data-fossil-sand]');
        return (
          mask &&
          sand.closest('[mask]').getAttribute('mask') === `url(#${mask.id})`
        );
      }),
    'The erased path should actually cut through the painted sand.',
  );
  assert.equal((await proofPath(page)) ?? '', '');
}

export async function brushPebble(page, input) {
  const before = await found(page);
  const oldMask = await proofPath(page);
  const beforeCredits = [
    await credit(page, 'ammonite'),
    await credit(page, 'fern'),
  ];
  await stroke(page, input, pebble);
  assert.equal(await beach(page).getAttribute('data-fossil-phase'), 'miss');
  assert.deepEqual(await found(page), before);
  assert.deepEqual(
    [await credit(page, 'ammonite'), await credit(page, 'fern')],
    beforeCredits,
  );
  assert.equal(await proofPath(page), oldMask);
  for (const name of before) {
    await beach(page).locator(`[data-fossil-find="${name}"]:visible`).waitFor();
  }
}

export async function uncover(page, input, name) {
  const before = await found(page);
  const { left, right, heights } = rows[name];
  const center = (left + right) / 2;
  const from = [center - 10, heights[0]],
    to = [center + 10, heights[0]];
  const covered = await proofPath(page);
  await stroke(page, input, from, to);
  const cleared = await proofPath(page);
  assert.ok(
    cleared && cleared !== covered,
    'A brush stroke should cut a visible path through the sand.',
  );
  assert.ok(
    await beach(page)
      .locator('[data-fossil-footprint]')
      .evaluate(
        (path, [x, y]) => {
          const box = path.ownerSVGElement.viewBox.baseVal;
          return path.isPointInFill(
            new globalThis.DOMPoint(
              (box.width * x) / 100,
              (box.height * y) / 100,
            ),
          );
        },
        [center, heights[0]],
      ),
    'The sand must open along the stroke, including halfway between its ends.',
  );
  const partial = await credit(page, name);
  assert.ok(
    partial > 0 && partial < 100,
    'A single small patch should reveal part of the fossil.',
  );
  await stroke(page, input, from, to);
  assert.equal(
    await proofPath(page),
    cleared,
    'Retracing the same sand earns no new area.',
  );
  assert.equal(await credit(page, name), partial);
  for (const height of heights) {
    if ((await found(page)).includes(name)) break;
    await stroke(page, input, [left, height], [right, height]);
  }
  assert.deepEqual(await found(page), [...before, name]);
  assert.equal(await credit(page, name), 100);
  assert.equal(
    await beach(page).locator(`[data-fossil-sand="${name}"]`).count(),
    0,
  );
  await beach(page).locator(`[data-fossil-find="${name}"]:visible`).waitFor();
}

export async function openShore(
  page,
  input,
  press = (control) => activate(control, input),
) {
  assert.equal(await beach(page).getAttribute('data-fossil-phase'), 'ready');
  const art = beach(page).locator('[data-fossil-art]');
  const stones = await art.getAttribute('src');
  await press(fossilAction(page, 'shore'));
  await page.locator('[data-fossil-phase="shore"]').waitFor();
  await art.evaluate((img) => img.decode());
  assert.ok(
    stones !== (await art.getAttribute('src')),
    'Returning to shore reveals a different painting.',
  );
  await fossilAction(page, 'replay').waitFor();
}
