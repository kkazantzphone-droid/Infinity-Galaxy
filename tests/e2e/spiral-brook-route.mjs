import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-brook-story]',
  action = (k) => '[data-brook-action="' + k + '"]',
  hit = (p, f, k) => f(p.locator(action(k))),
  memory = new WeakMap();
const state = (p) =>
  p.locator(root).evaluate((n) => ({
    phase: Number(n.dataset.brookPhase),
    angle: Number(n.dataset.brookAngle),
    stream: Number(n.dataset.brookStream),
    fill: Number(n.dataset.brookFill),
    dip: n.dataset.brookDip,
    bath: n.dataset.brookBath,
    guest: n.querySelector('[data-brook-guest]').getAttribute('href').length,
    helix: n.querySelector('[data-brook-helix]').getAttribute('d'),
    water: [...n.querySelectorAll('[data-brook-pocket]')].map((e) => [
      Number(e.dataset.brookPocket),
      Number(e.dataset.waterVolume),
      e.querySelector('path').getAttribute('d'),
    ]),
  }));
function conserved(s) {
  assert.ok(
    Math.abs(
      s.fill + s.stream + s.water.reduce((total, row) => total + row[1], 0) - 8,
    ) < 1e-7,
  );
}
async function fill(p, f, stage, observe) {
  const harbour = await atStoryHarbour(p);
  if (stage || !harbour) await hit(p, f, 'steeper');
  if (stage && !harbour) await hit(p, f, 'steeper');
  if (!harbour) await hit(p, f, 'shallow');
  const target = harbour ? 0.61 : 1.04;
  for (let i = 0; i < 36; i++) {
    const s = await state(p);
    conserved(s);
    if (s.fill >= target) break;
    await hit(p, f, 'forward');
    if (i === 3) {
      const inside = await state(p);
      assert.ok(inside.water.length > 0);
      await observe?.('water-travelling-uphill');
    }
  }
  const s = await state(p);
  assert.ok(s.fill >= target);
  assert.ok(await p.locator(action('keep')).isEnabled());
  await observe?.(stage ? 'hedgehog-high-bath' : 'wren-low-bath');
  await hit(p, f, 'keep');
  return s;
}
export const spiralBrook = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-brook-stage="0"]').waitFor();
    const s = await state(p);
    assert.equal(s.fill, 0);
    assert.equal(s.phase, 0);
  },
  async wrong(p, f, observe) {
    await hit(p, f, 'forward');
    const caught = await state(p);
    assert.equal(caught.water.length, 1);
    await hit(p, f, 'reverse');
    const back = await state(p);
    assert.deepEqual(back.water, []);
    conserved(back);
    await hit(p, f, 'forward');
    for (let i = 0; i < 3; i++) await hit(p, f, 'steeper');
    const dry = await state(p);
    assert.equal(dry.angle, 69);
    assert.equal(dry.water.length, 0);
    conserved(dry);
    await observe?.('water-drained-back-to-brook');
    for (let i = 0; i < 3; i++) await hit(p, f, 'lower');
    await hit(p, f, 'reverse');
  },
  async first(p, f, observe) {
    memory.set(p, await fill(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const pair = [memory.get(p), await fill(p, f, 1, observe)];
    await p.locator(root + '[data-brook-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-brook-picture="' + i + '"]'));
      assert.deepEqual(await state(p), pair[i]);
      await hit(p, f, 'first');
      const first = await state(p);
      assert.equal(first.stream, 8);
      assert.equal(first.fill, 0);
      await hit(p, f, 'next');
      conserved(await state(p));
      await hit(p, f, 'last');
      assert.deepEqual(await state(p), pair[i]);
    }
    await observe?.('two-earned-woodland-baths');
  },
};
