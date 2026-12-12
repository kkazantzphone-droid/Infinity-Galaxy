import { tabBudget } from './story-keyboard.mjs';
import assert from 'node:assert/strict';

const root = '[data-sail-loft]';
const boats = [
  { colour: 'green', dyes: ['blue', 'yellow'] },
  { colour: 'orange', dyes: ['yellow', 'red'] },
  { colour: 'purple', dyes: ['red', 'blue'] },
];
const boat = (page, index) => page.locator(`[data-sail-boat="${index}"]`);
const action = (page, name) => page.locator(`[data-sail-action="${name}"]`);
const waitPhase = (page, phase) =>
  page.locator(`${root}[data-sail-phase="${phase}"]`).waitFor();
const attr = (page, name) =>
  page.locator(root).getAttribute('data-sail-' + name);

async function keyboardPress(button) {
  const limit = await tabBudget(button.page());
  for (let i = 0; i < limit; i++) {
    if (await button.evaluate((el) => el === el.ownerDocument.activeElement)) {
      await button.page().keyboard.press('Space');
      return;
    }
    await button.page().keyboard.press('Tab');
  }
  assert.fail('Tab could not reach ' + button);
}
async function prints(surface) {
  const marks = surface.locator('[data-sail-mark]');
  const painted = await marks.evaluateAll((els) =>
    els
      .filter((el) => {
        const bounds = el.getBoundingClientRect();
        return bounds.width > 0 && bounds.height > 0;
      })
      .map((el) => el.dataset.sailMark),
  );
  return [...new Set(painted)].sort();
}
const paintSamples = new WeakMap();
async function checkPaint(page, surface, colour) {
  const fill = await surface
    .locator('[data-sail-fabric]')
    .evaluate(
      (path) => path.ownerDocument.defaultView.getComputedStyle(path).fill,
    );
  assert.ok(fill && fill !== 'none' && fill !== 'transparent');
  if (!paintSamples.has(page)) paintSamples.set(page, new Map());
  const seen = paintSamples.get(page);
  if (seen.has(colour)) {
    assert.equal(
      fill,
      seen.get(colour),
      'The same fabric colour should carry from order to cloth to fleet.',
    );
  } else {
    assert.ok(
      ![...seen.values()].includes(fill),
      'Distinct dye mixtures need distinct visible fills.',
    );
    seen.set(colour, fill);
  }
}
async function cloth(page, colour, dyes) {
  assert.equal(await attr(page, 'colour'), colour);
  assert.equal(await attr(page, 'dyes'), dyes.join(','));
  await checkPaint(page, page.locator('[data-sail-cloth]'), colour);
  assert.deepEqual(
    await prints(page.locator('[data-sail-cloth]')),
    [...dyes].sort(),
  );
}
async function select(page, press, index) {
  if ((await attr(page, 'selected')) !== String(index)) {
    await press(boat(page, index));
  }
  await page.locator(`${root}[data-sail-selected="${index}"]`).waitFor();
  await checkPaint(
    page,
    page.locator('[data-sail-target]'),
    boats[index].colour,
  );
  assert.deepEqual(
    await prints(page.locator('[data-sail-target]')),
    [...boats[index].dyes].sort(),
  );
}
async function dip(page, press, dye, phase) {
  const vat = page.locator(`[data-sail-dye="${dye}"]`);
  const pool = page.locator(`[data-sail-pool="${dye}"]`);
  const [hit, pigment] = await Promise.all([
    vat.boundingBox(),
    pool.boundingBox(),
  ]);
  assert.ok(hit?.width && pigment?.width && pigment.height);
  const x = pigment.x + pigment.width / 2,
    y = pigment.y + pigment.height / 2;
  assert.ok(
    x >= hit.x &&
      x <= hit.x + hit.width &&
      y >= hit.y &&
      y <= hit.y + hit.height,
    'The pictured dye must be inside its hit target.',
  );
  await press(vat);
  await waitPhase(page, phase);
  if (phase === 'one') {
    const poolFill = await pool.evaluate(
      (el) => el.ownerDocument.defaultView.getComputedStyle(el).fill,
    );
    const fabricFill = await page
      .locator('[data-sail-cloth] [data-sail-fabric]')
      .evaluate((el) => el.ownerDocument.defaultView.getComputedStyle(el).fill);
    assert.equal(fabricFill, poolFill);
  }
}
async function rinse(page, press) {
  await press(action(page, 'rinse'));
  await waitPhase(page, 'white');
  await cloth(page, 'white', []);
}
async function showWrongMix(page, press, dyes, colour) {
  await dip(page, press, dyes[0], 'one');
  await cloth(page, dyes[0], dyes.slice(0, 1));
  await dip(page, press, dyes[1], 'wrong');
  await cloth(page, colour, dyes);
  assert.ok(
    !(await action(page, 'hoist').isVisible()) ||
      !(await action(page, 'hoist').isEnabled()),
  );
}
async function hoist(page, press, index, dyes, count) {
  const target = boats[index];
  await dip(page, press, dyes[1], 'match');
  await cloth(page, target.colour, dyes);
  await press(action(page, 'hoist'));
  await page
    .locator(`[data-sail-boat="${index}"][data-sail-hoisted="true"]`)
    .waitFor({ state: 'attached' });
  assert.equal(Number(await attr(page, 'count')), count);
  const raised = boat(page, index).locator('[data-sail-raised]');
  await checkPaint(page, raised, target.colour);
  assert.deepEqual(await prints(raised), [...target.dyes].sort());
}
async function reverseOrder(page, press) {
  return (
    press === keyboardPress ||
    page.evaluate(() => globalThis.navigator.maxTouchPoints > 0)
  );
}
export const sails = {
  root,
  home: '[data-sail-action="home"]',
  replay: '[data-sail-action="replay"]',
  keyboardPress,
  async start(page) {
    await waitPhase(page, 'choose');
    await page.locator('[data-sail-art]').evaluate((img) => img.decode());
    assert.equal(Number(await attr(page, 'count')), 0);
    assert.equal(
      await page
        .locator('[data-sail-boat][data-sail-hoisted="false"]:visible')
        .count(),
      3,
    );
  },
  async wrong(page, press) {
    await select(page, press, 0);
    await showWrongMix(page, press, ['red', 'yellow'], 'orange');
    assert.equal(Number(await attr(page, 'count')), 0);
    await rinse(page, press);
  },
  async first(page, press) {
    const reverse = await reverseOrder(page, press);
    const index = reverse ? 2 : 0;
    const dyes = reverse ? [...boats[index].dyes].reverse() : boats[index].dyes;
    await select(page, press, index);
    await waitPhase(page, 'white');
    await dip(page, press, dyes[0], 'one');
    await cloth(page, dyes[0], [dyes[0]]);
    await select(page, press, 1);
    await cloth(page, 'white', []);
    await select(page, press, index);
    await cloth(page, dyes[0], [dyes[0]]);
    await hoist(page, press, index, dyes, 1);
  },
  async finish(page, press) {
    const reverse = await reverseOrder(page, press);
    const first = reverse ? 2 : 0;
    const other = reverse ? 0 : 2;
    await select(page, press, 1);
    await showWrongMix(page, press, ['red', 'blue'], 'purple');
    assert.equal(
      await boat(page, first).getAttribute('data-sail-hoisted'),
      'true',
    );
    await rinse(page, press);
    for (const [index, count] of [
      [1, 2],
      [other, 3],
    ]) {
      await select(page, press, index);
      const dyes = reverse
        ? [...boats[index].dyes].reverse()
        : boats[index].dyes;
      await dip(page, press, dyes[0], 'one');
      await hoist(page, press, index, dyes, count);
    }
    await waitPhase(page, 'ready');
    const art = page.locator('[data-sail-art]');
    const workshop = await art.getAttribute('src');
    await press(action(page, 'launch'));
    await waitPhase(page, 'fleet');
    await art.evaluate((img) => img.decode());
    assert.ok((await art.getAttribute('src')) !== workshop);
    for (const [index, recipe] of boats.entries()) {
      const sail = page.locator(`[data-sail-fleet="${index}"]`);
      await sail.waitFor();
      await checkPaint(page, sail, recipe.colour);
      assert.deepEqual(await prints(sail), [...recipe.dyes].sort());
    }
    await action(page, 'replay').waitFor();
  },
};
