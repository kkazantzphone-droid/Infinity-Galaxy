import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-seed-root]';
const action = (name) => '[data-seed-action="' + name + '"]';
const use = (page, press, name) => press(page.locator(action(name)));
const board = (page, drum) =>
  page.locator(root + ' [data-seed-board="' + drum + '"]').first();
const kept = new WeakMap();

async function grains(boardView) {
  const picture = await boardView
    .locator('[data-seed-grain]')
    .evaluateAll((nodes) =>
      nodes.map((node) => [
        Number(node.dataset.seedGrain),
        Number(node.dataset.u),
        Number(node.dataset.v),
      ]),
    );
  assert.equal(picture.length, 64);
  assert.equal(new Set(picture.map(([id]) => id)).size, 64);
  assert.ok(picture.every(([, u, v]) => u >= 0 && u <= 1 && v >= 0 && v <= 1));
  return picture;
}

async function settle(page) {
  await page.locator(root + '[data-buzzing="false"]').waitFor();
}

async function makePicture(page, press, first, observe) {
  const harbour = await atStoryHarbour(page);
  const drum = first === harbour ? 'acorn' : 'berry';
  await use(page, press, drum);
  await page.locator(root + '[data-drum="' + drum + '"]').waitFor();
  const drawing = board(page, drum);
  const scoop = (drum === 'acorn') === harbour ? 'gold' : 'ruby';
  await use(page, press, scoop);
  assert.equal(await drawing.getAttribute('data-seed-scoop'), scoop);
  await use(page, press, 'center');
  const start = await grains(drawing);
  const vertical = drum === 'berry' || harbour ? 'up' : 'down';
  for (let n = 0; n < 2; n++) await use(page, press, vertical);
  if (drum === 'berry') {
    const horizontal = harbour ? 'left' : 'right';
    for (let n = 0; n < 2; n++) await use(page, press, horizontal);
  }
  assert.notDeepEqual(await grains(drawing), start);
  const contact = await drawing
    .locator('[data-seed-beetle]')
    .getAttribute('transform');
  for (let n = 0; n < 5; n++) {
    await use(page, press, 'buzz');
    await settle(page);
    if (await page.locator(action('keep')).isEnabled()) break;
  }
  assert.ok(await page.locator(action('keep')).isEnabled());
  const finish = await grains(drawing);
  const moved = finish.filter(
    ([, u, v], i) => Math.hypot(u - start[i][1], v - start[i][2]) > 0.01,
  );
  assert.ok(
    moved.length >= 16,
    'At least a quarter of the seeds travelled to the new pattern',
  );
  await observe?.(drum + '-quiet-lines');
  await use(page, press, 'keep');
  return { drum, scoop, contact, finish };
}

export const dancingSeeds = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page
      .locator(root + '[data-seed-phase="work"][data-drum="acorn"]')
      .waitFor();
    assert.equal(await page.locator(root).getAttribute('data-kept'), '');
    await grains(board(page, 'acorn'));
  },
  async wrong(page, press, observe) {
    const first = board(page, 'acorn');
    const original = await grains(first);
    await use(page, press, 'buzz');
    await settle(page);
    assert.deepEqual(await grains(first), original);
    assert.equal(await page.locator(action('keep')).isEnabled(), false);
    await observe?.('still-at-centre');
  },
  async first(page, press, observe) {
    kept.set(page, await makePicture(page, press, true, observe));
  },
  async finish(page, press, observe) {
    const pictures = [
      kept.get(page),
      await makePicture(page, press, false, observe),
    ];
    await page.locator(root + '[data-seed-phase="ready"]').waitFor();
    assert.notDeepEqual(pictures[0].finish, pictures[1].finish);
    await use(page, press, 'fair');
    await page.locator(root + '[data-seed-phase="fair"]').waitFor();
    for (const { drum, scoop, finish, contact } of pictures) {
      const displayed = board(page, drum);
      assert.deepEqual(await grains(displayed), finish);
      assert.equal(await displayed.getAttribute('data-seed-scoop'), scoop);
      assert.equal(
        await displayed.locator('[data-seed-beetle]').getAttribute('transform'),
        contact,
      );
    }
    await observe?.('both-dancing-seed-plates');
    for (const { drum, finish } of pictures) {
      await use(page, press, 'watch-' + drum);
      const step = page.locator(action('step'));
      await press(step);
      assert.notDeepEqual(await grains(board(page, drum)), finish);
      await use(page, press, 'zoom');
      const zoom = page
        .locator(root + ' [data-seed-board="' + drum + '"]')
        .last();
      for (let n = 0; n < 7 && (await step.isEnabled()); n++) await press(step);
      assert.deepEqual(await grains(zoom), finish);
      await use(page, press, 'both');
    }
  },
};
