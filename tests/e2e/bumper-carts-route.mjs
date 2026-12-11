import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-bumper-story]',
  action = (k) => '[data-bumper-action="' + k + '"]',
  memory = new WeakMap();
const hit = (p, f, k) => f(p.locator(action(k)));
const record = (p) =>
  p.locator(root + ' [data-cart]').evaluateAll((nodes) =>
    nodes.map((el) => ({
      x: Number(el.getAttribute('data-cart-x')),
      angle: Number(el.getAttribute('data-wheel-angle')),
      rim: el.querySelector('g[transform]')?.getAttribute('transform'),
    })),
  );
async function roll(p, f, stage, observe) {
  const title = await atStoryHarbour(p);
  const level = title ? 10 : stage ? 9 : 8;
  const gear = stage ? 'loop' : 'spring';
  await f(p.locator('[data-bumper-gear-choice="' + gear + '"]'));
  if (!title || !stage)
    await f(
      p.locator('[data-bumper-cargo="' + (title ? 'front' : 'back') + '"]'),
    );
  for (let i = 3; i < level; i++) await hit(p, f, 'pull');
  const start = await record(p);
  await hit(p, f, 'launch');
  await hit(p, f, 'impact');
  const contact = await record(p);
  assert.ok(Math.abs(contact[1].x - contact[0].x - 27) < 0.001);
  assert.equal(contact[1].angle, 0);
  assert.ok(contact[0].angle > 0);
  await hit(p, f, 'after');
  const final = await record(p);
  if (stage) assert.ok(Math.abs(final[1].x - final[0].x - 27) < 0.001);
  else if (title) assert.ok(final[0].x < contact[0].x);
  else assert.ok(final[0].x > contact[0].x);
  assert.ok(final[1].x > contact[1].x);
  assert.equal(await p.locator(root).getAttribute('data-bumper-good'), 'true');
  await observe?.(stage ? 'coupled-picnic-stop' : 'separate-spring-stop');
  await hit(p, f, 'keep');
  return { start, contact, final, level, gear };
}
export const bumperCarts = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(p) {
    await p
      .locator(root + '[data-bumper-fair="0"][data-bumper-final="false"]')
      .waitFor();
    assert.equal(await p.locator(root).getAttribute('data-bumper-pull'), '3');
  },
  async wrong(p, f, observe) {
    await hit(p, f, 'keep');
    await hit(p, f, 'launch');
    await hit(p, f, 'after');
    assert.equal(
      await p.locator(root).getAttribute('data-bumper-good'),
      'false',
    );
    await observe?.('first-short-push');
    await hit(p, f, 'setup');
  },
  async first(p, f, observe) {
    memory.set(p, await roll(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const stops = [memory.get(p), await roll(p, f, 1, observe)];
    await p.locator(root + '[data-bumper-final="true"]').waitFor();
    for (const [i, s] of stops.entries()) {
      await f(p.locator('[data-bumper-picture="' + i + '"]'));
      assert.equal(
        await p.locator(root).getAttribute('data-bumper-gear'),
        s.gear,
      );
      assert.deepEqual(await record(p), s.final);
      await hit(p, f, 'rewind');
      assert.deepEqual(await record(p), s.start);
      await hit(p, f, 'impact');
      assert.deepEqual(await record(p), s.contact);
      await hit(p, f, 'after');
      await hit(p, f, 'zoom');
      assert.deepEqual(await record(p), s.final);
      assert.equal(
        await p
          .locator('[data-bumper-track]')
          .getAttribute('data-bumper-close'),
        'true',
      );
      await hit(p, f, 'zoom');
    }
    await observe?.('two-personal-parade-stops');
  },
};
