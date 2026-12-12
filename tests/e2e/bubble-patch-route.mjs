import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-bubble-patch]';
const action = (id) => '[data-patch-action="' + id + '"]';
const use = (page, press, id) => press(page.locator(action(id)));
const savedRepairs = new WeakMap();
const area = (page, stage) =>
  page.locator(root + '[data-patch-stage="' + stage + '"]');
async function state(page) {
  return page.locator(root).evaluate((b) => ({
    stage: b.dataset.patchStage,
    rider: b.dataset.patchRider,
    rotation: +b.dataset.patchRotation,
    pressure: +b.dataset.patchPressure,
    mark: b.dataset.patchMark,
    note: b.dataset.patchNote,
    mask: +b.dataset.patchMask,
    count: +b.dataset.patchCount,
  }));
}
async function markLeak(page, press) {
  const jets = page.locator('[data-patch-jet]');
  for (let turn = 0; turn < 12 && !(await jets.count()); turn++)
    await use(page, press, 'cw');
  assert.ok(await jets.count(), 'A submerged leak sends up visible bubbles.');
  if (press === keyboardPress) await use(page, press, 'chalk');
  else await press(jets.first());
  const leak = await state(page);
  assert.equal(leak.note, 'chalked');
  assert.ok(leak.mark !== null && leak.mark !== '');
  return Number(leak.mark);
}
async function fix(page, press, rider, observe) {
  const opening = await state(page);
  assert.equal(opening.stage, 'bath');
  assert.equal(opening.rider, rider);
  const code = page.locator('[data-flight-code]').first();
  const older =
    (await code.count()) > 0 && (await code.textContent()) !== 'IG1-H-0-D';
  const seals = [];
  for (let i = 0; i < (rider === 'rabbit' ? 1 : 2); i++) {
    if (press === keyboardPress) await use(page, press, 'pump');
    else await press(page.locator('[data-patch-pump] rect').last());
    const at = await markLeak(page, press);
    await observe?.(rider + '-chalked-leak-' + (i + 1));
    await use(page, press, 'lift');
    await area(page, 'bench').waitFor();
    const before = await state(page);
    await use(page, press, 'patch');
    const slipped = await state(page);
    assert.equal(slipped.note, 'slipped');
    assert.equal(slipped.count, before.count);
    if (press === keyboardPress) await use(page, press, 'dry');
    else await press(page.locator('[data-patch-cloth]'));
    const firstShape = older ? 'leaf' : 'flower';
    const secondShape = older ? 'flower' : 'leaf';
    const shape = rider === 'rabbit' || i === 1 ? firstShape : secondShape;
    await use(page, press, shape);
    await use(page, press, 'patch');
    const sealed = await state(page);
    assert.equal(sealed.note, 'stuck');
    assert.equal(sealed.count, i + 1);
    if (i === 1) {
      await use(page, press, 'undo');
      assert.equal((await state(page)).count, 1);
      await use(page, press, 'patch');
      assert.equal((await state(page)).count, 2);
    }
    seals.push({ at, shape });
    await observe?.(rider + '-seal-' + (i + 1));
    await use(page, press, 'bath');
    await area(page, 'bath').waitFor();
    await use(page, press, 'inspect');
    assert.equal((await state(page)).stage, 'bath');
  }
  await use(page, press, 'pump');
  await use(page, press, 'pump');
  for (let turn = 0; turn < 12; turn++) await use(page, press, 'cw');
  const checked = await state(page);
  assert.equal(checked.mask, 0xffffff);
  assert.ok(checked.pressure >= 25);
  assert.equal(await page.locator('[data-patch-jet]').count(), 0);
  await use(page, press, 'inspect');
  await area(page, 'ready').waitFor();
  await observe?.(rider + '-inflated-and-checked');
  return seals;
}
export const patchShop = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await area(page, 'bath').waitFor();
    const opening = await state(page);
    assert.equal(opening.rider, 'rabbit');
    assert.equal(opening.count, 0);
  },
  async wrong(page, press, observe) {
    await use(page, press, 'chalk');
    assert.equal((await state(page)).note, 'find');
    await use(page, press, 'lift');
    const s = await state(page);
    assert.equal(s.stage, 'bath');
    assert.equal(s.count, 0);
    await observe?.('find-the-leak-before-lifting');
  },
  async first(page, press, observe) {
    const rabbit = await fix(page, press, 'rabbit', observe);
    savedRepairs.set(page, { rabbit });
    await use(page, press, 'next');
    await area(page, 'bath').waitFor();
    assert.equal((await state(page)).rider, 'hedgehog');
  },
  async finish(page, press, observe) {
    const repairs = savedRepairs.get(page);
    repairs.hedgehog = await fix(page, press, 'hedgehog', observe);
    await use(page, press, 'show');
    await area(page, 'picnic').waitFor();
    for (const [rider, expected] of Object.entries(repairs)) {
      const kept = page.locator('[data-patch-keepsake="' + rider + '"]');
      const actual = await kept
        .locator('[data-patch-seal]')
        .evaluateAll((nodes) =>
          nodes.map((el) => ({
            at: Number(el.getAttribute('data-at')),
            shape: el.getAttribute('data-shape'),
          })),
        );
      assert.deepEqual(actual, expected);
      await use(page, press, 'ride-' + rider);
      await use(page, press, 'travel');
      assert.ok(Number(await kept.getAttribute('data-travel')) >= 0.25);
    }
    await observe?.('two-personally-repaired-tyres');
    return repairs;
  },
};
