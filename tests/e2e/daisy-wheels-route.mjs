import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-daisy-wheels]';
const action = (name) => '[data-daisy-action="' + name + '"]';
async function use(page, press, name) {
  await press(page.locator(action(name)));
  if (name === 'round')
    await page.locator(root + '[data-daisy-turning="false"]').waitFor();
}
const paper = '[data-daisy-paper]';
const drawings = new WeakMap();
const inkColours = { rose: '#bd355a', blue: '#285ea0', gold: '#ae6807' };

function state(page) {
  return page.locator(root).evaluate((b) => ({
    phase: b.dataset.daisyPhase,
    guest: b.dataset.daisyGuest,
    selected: b.dataset.daisySelected,
    note: b.dataset.daisyNote,
    theta: Number(b.dataset.daisyTheta),
  }));
}
function ink(page, scope = paper) {
  return page.locator(scope + ' [data-daisy-stroke]').evaluateAll((paths) =>
    paths.map((path) => ({
      d: path.getAttribute('d'),
      pigment: path.getAttribute('stroke'),
    })),
  );
}
async function complete(page, press, guest, pigment, hole) {
  const wheel = guest === 'bee' ? 'clover' : 'aster';
  assert.equal((await state(page)).guest, guest);
  for (const id of [wheel, hole, pigment]) await use(page, press, id);
  await use(page, press, guest === 'bee' ? 'step' : 'round');
  await use(page, press, 'hang');
  assert.equal((await state(page)).note, 'more');
  await use(page, press, 'round');
  const stage = page.locator(root);
  const heightBeforeReady = (await stage.boundingBox()).height;
  await use(page, press, 'round');
  assert.ok(
    Math.abs((await stage.boundingBox()).height - heightBeforeReady) < 1,
    'Finishing the flower must keep the controls and drawing surface in place',
  );
  const sheet = await ink(page);
  assert.equal(sheet.at(-1).pigment, inkColours[pigment]);
  const numbers = sheet
    .at(-1)
    .d.match(/-?[\d.]+/g)
    .map(Number);
  assert.ok(numbers.length > 200);
  assert.ok(
    Math.hypot(numbers[0] - numbers.at(-2), numbers[1] - numbers.at(-1)) < 0.02,
  );
  await use(page, press, 'hang');
  return sheet;
}
export const daisy = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page.locator(root).waitFor();
    const s = await state(page);
    assert.equal(s.phase, 'studio');
    assert.equal(s.guest, 'bee');
    assert.deepEqual(await ink(page), []);
  },
  async wrong(page, press, observe) {
    await use(page, press, 'round');
    const circle = await ink(page);
    assert.equal(circle.length, 1);
    const values = circle[0].d.match(/-?[\d.]+/g).map(Number);
    for (let i = 0; i < values.length; i += 2)
      assert.ok(Math.abs(Math.hypot(values[i], values[i + 1]) - 30) < 0.02);
    await use(page, press, 'hang');
    assert.equal((await state(page)).note, 'circle');
    await observe?.('centre-pencil-drew-a-circle');
    await use(page, press, 'pen');
    if (press !== keyboardPress) {
      const scene = page.locator('[data-daisy-scene]');
      await scene.scrollIntoViewIfNeeded();
      const position = await scene.evaluate((svg) => {
        const q = new window.DOMPoint(200, 177).matrixTransform(
          svg.getScreenCTM(),
        );
        const hit = document.elementFromPoint(q.x, q.y);
        return {
          x: q.x,
          y: q.y,
          onWheel: !!hit?.closest('g[data-daisy-wheel]'),
          touch: navigator.maxTouchPoints > 0,
        };
      });
      assert.equal(position.onWheel, false);
      if (position.touch) await page.touchscreen.tap(position.x, position.y);
      else await page.mouse.click(position.x, position.y);
      assert.equal(
        await page.locator(root).getAttribute('data-daisy-pen'),
        'false',
      );
    }
    const previous = (await state(page)).theta;
    await use(page, press, 'step');
    assert.ok(
      Math.abs((await state(page)).theta - previous - Math.PI / 3) < 0.001,
    );
    assert.deepEqual(await ink(page), circle);
    for (const id of ['aster', 'rim', 'round', 'round', 'round', 'hang'])
      await use(page, press, id);
    assert.equal((await state(page)).note, 'wrong');
    assert.deepEqual((await ink(page))[0], circle[0]);
  },
  async first(page, press, observe) {
    const code = page.locator('[data-flight-code]').first();
    const alternate =
      (await code.count()) > 0 && (await code.textContent()) !== 'IG1-H-0-D';
    const bee = await complete(
      page,
      press,
      'bee',
      alternate ? 'gold' : 'rose',
      alternate ? 'middle' : 'rim',
    );
    assert.equal((await state(page)).guest, 'butterfly');
    drawings.set(page, { bee, alternate });
    await observe?.('bee-picture-kept-for-the-fair');
  },
  async finish(page, press, observe) {
    const { bee, alternate } = drawings.get(page);
    const butterfly = await complete(
      page,
      press,
      'butterfly',
      alternate ? 'blue' : 'gold',
      alternate ? 'rim' : 'middle',
    );
    assert.equal((await state(page)).phase, 'fair');
    for (const [guest, expected] of [
      ['butterfly', butterfly],
      ['bee', bee],
    ]) {
      await use(page, press, guest);
      const frame = '[data-daisy-frame="' + guest + '"]';
      assert.equal((await state(page)).selected, guest);
      assert.equal(
        await page.locator(frame).getAttribute('data-daisy-viewed'),
        'true',
      );
      assert.deepEqual(await ink(page, frame), expected);
    }
    await observe?.('both-original-spirograph-drawings');
  },
};
