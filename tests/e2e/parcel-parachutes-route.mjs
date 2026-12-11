import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-parcel-parachutes]';
const action = (id) => '[data-para-action="' + id + '"]';
const pressAction = (page, press, id) => press(page.locator(action(id)));
const journeys = new WeakMap();
async function state(p) {
  return p.locator(root).evaluate((b) => ({
    phase: b.dataset.paraPhase,
    meadow: b.dataset.paraMeadow,
    cloth: b.dataset.paraCloth,
    opened: b.dataset.paraOpened,
    x: Number(b.dataset.paraX),
    y: Number(b.dataset.paraY),
    fill: Number(b.dataset.paraFill),
    speed: Number(b.dataset.paraVy),
    result: b.dataset.paraResult,
  }));
}
async function settle(p, press) {
  for (let i = 0; i < 30 && (await state(p)).phase === 'fall'; i++) {
    await pressAction(p, press, 'step');
  }
  const landed = await state(p);
  assert.equal(landed.phase, 'landed');
  assert.equal(landed.y, 286);
  return landed;
}
async function deliver(p, press, meadow, later, observe) {
  const cloth = later ? 'coral' : 'teal';
  await pressAction(p, press, cloth);
  if (later) {
    for (let i = 0; i < 3; i++)
      await pressAction(p, press, meadow === 'daisies' ? 'right' : 'left');
  }
  const setup = await state(p);
  assert.equal(setup.meadow, meadow);
  assert.equal(setup.cloth, cloth);
  await pressAction(p, press, 'release');
  if (later) await pressAction(p, press, 'step');
  const packed = await state(p);
  assert.equal(packed.fill, 0);
  if (press === keyboardPress) await pressAction(p, press, 'open');
  else await press(p.locator('[data-para-part="ring"]'));
  const open = await state(p);
  assert.equal(Number(open.opened), packed.y);
  await pressAction(p, press, 'step');
  const half = await state(p);
  assert.ok(half.fill > 0 && half.fill < 1);
  await observe?.(meadow + '-canopy-inflating');
  const landed = await settle(p, press);
  assert.equal(landed.result, 'delivered');
  assert.ok(landed.fill >= 0.78 && landed.speed <= 76);
  await observe?.(meadow + '-gift-arrives');
  return { start: setup.x, opened: packed.y, cloth };
}
export const parachutes = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root).waitFor();
    const s = await state(p);
    assert.equal(s.phase, 'setup');
    assert.equal(s.meadow, 'daisies');
    assert.equal(s.x, 310);
  },
  async wrong(p, press, observe) {
    await pressAction(p, press, 'release');
    const moss = await settle(p, press);
    assert.equal(moss.result, 'moss');
    assert.equal(moss.fill, 0);
    await observe?.('moss-catches-the-packed-parcel');
    await pressAction(p, press, 'again');
    assert.equal((await state(p)).phase, 'setup');
  },
  async first(p, press, observe) {
    const code = p.locator('[data-flight-code]').first();
    const later =
      (await code.count()) > 0 && (await code.textContent()) !== 'IG1-H-0-D';
    const first = await deliver(p, press, 'daisies', later, observe);
    journeys.set(p, { later, first });
    await pressAction(p, press, 'next');
    assert.equal((await state(p)).meadow, 'bluebells');
  },
  async finish(p, press, observe) {
    const { later, first } = journeys.get(p);
    const second = await deliver(p, press, 'bluebells', later, observe);
    await pressAction(p, press, 'show');
    assert.equal((await state(p)).phase, 'picnic');
    for (const [garden, expected] of Object.entries({
      daisies: first,
      bluebells: second,
    })) {
      const kept = p.locator('[data-para-keepsake="' + garden + '"]');
      assert.equal(
        Number(await kept.getAttribute('data-start')),
        expected.start,
      );
      assert.equal(
        Number(await kept.getAttribute('data-opened')),
        expected.opened,
      );
      assert.equal(await kept.getAttribute('data-cloth'), expected.cloth);
      assert.ok(
        await kept
          .locator('[data-para-trail]')
          .evaluate((el) => el.getTotalLength() > 233),
      );
      await pressAction(p, press, 'play-' + garden);
      await pressAction(p, press, 'step');
    }
    await observe?.('both-original-parachute-trails');
  },
};
