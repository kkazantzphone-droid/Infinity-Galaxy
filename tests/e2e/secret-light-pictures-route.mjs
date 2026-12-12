import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-light-story]',
  act = (a) => '[data-light-action="' + a + '"]',
  piece = (i) => '[data-light-piece="' + i + '"]';
const hit = (p, f, a) => f(p.locator(act(a)));
const memory = new WeakMap();
async function picture(p) {
  return p.locator(root).evaluate((el) => ({
    animal: el.dataset.lightAnimal,
    layers: el.dataset.lightLayers,
    angle: el.dataset.lightAngle,
    bare: el.querySelector('[data-light-bare]').getAttribute('fill'),
    colours: Array.from(el.querySelectorAll('[data-light-colour]'), (n) =>
      n.getAttribute('fill'),
    ),
    grip: el.querySelector('[data-light-grip]').getAttribute('transform'),
  }));
}
async function compose(p, f, stage, observe) {
  const harbour = await atStoryHarbour(p);
  const isFish = stage === 1;
  const areas = harbour
    ? isFish
      ? [1, 2, 2]
      : [0, 0, 2]
    : isFish
      ? [0, 1, 1]
      : [1, 2];
  for (const i of areas) await f(p.locator(piece(i)));
  const light = await picture(p);
  assert.notEqual(light.colours[areas[0]], light.bare);
  assert.ok(await p.locator(act('keep')).isDisabled());
  const steps = harbour ? 6 : 5;
  for (let i = 0; i < steps; i++) await hit(p, f, harbour ? 'right' : 'left');
  const view = await picture(p);
  assert.notEqual(view.grip, light.grip);
  assert.notEqual(view.bare, light.bare);
  assert.ok(new Set(view.colours).size >= 2);
  assert.equal(view.animal, isFish ? 'fish' : 'bird');
  assert.equal(view.angle, String(harbour ? 90 : 285));
  assert.ok(await p.locator(act('keep')).isEnabled());
  await observe?.(isFish ? 'glowing-fins' : 'glowing-feathers');
  await hit(p, f, 'keep');
  return view;
}
export const secretLightPictures = {
  root,
  home: act('home'),
  replay: act('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-light-stage="0"]').waitFor();
    assert.equal((await picture(p)).layers, '0,0,0');
  },
  async wrong(p, f, observe) {
    await f(p.locator(piece(0)));
    const crease = await picture(p);
    assert.equal(crease.layers, '1,0,0');
    await hit(p, f, 'right');
    assert.ok(await p.locator(act('keep')).isDisabled());
    await observe?.('one-clear-feather');
    await hit(p, f, 'back');
    await hit(p, f, 'left');
    const bare = await picture(p);
    assert.equal(bare.layers, '0,0,0');
    assert.ok(bare.colours.every((c) => c === bare.bare));
  },
  async first(p, f, observe) {
    memory.set(p, await compose(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const pair = [memory.get(p), await compose(p, f, 1, observe)];
    await p.locator(root + '[data-light-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-light-picture="' + i + '"]'));
      assert.deepEqual(await picture(p), pair[i]);
      await hit(p, f, 'right');
      const shifted = await picture(p);
      assert.notDeepEqual(shifted.colours, pair[i].colours);
      assert.equal(shifted.layers, pair[i].layers);
      await hit(p, f, 'back');
      assert.deepEqual(await picture(p), pair[i]);
    }
    await observe?.('two-secret-windows');
  },
};
