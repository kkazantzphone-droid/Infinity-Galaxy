import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-curl]';
const action = (id) => '[data-curl-action="' + id + '"]';
const records = new WeakMap();
const tap = (p, press, id) => press(p.locator(action(id)));
const trail = (p) =>
  p
    .locator('[data-curl-scene] [data-curl-trail="current"]')
    .getAttribute('points');
async function settled(p) {
  await p.locator(root + '[data-curl-moving="false"]').waitFor();
}
async function slide(p, press) {
  await tap(p, press, 'send');
  await settled(p);
  for (
    let i = 0;
    i < 8 &&
    (await p.locator(root).getAttribute('data-curl-phase')) === 'gliding';
    i++
  ) {
    await tap(p, press, 'glide');
    await settled(p);
  }
  assert.equal(
    await p.locator(root).getAttribute('data-curl-phase'),
    'stopped',
  );
}
async function successful(p, press, lane, observe) {
  if (!(await atStoryHarbour(p)) && lane === 0) await tap(p, press, 'down');
  await tap(p, press, 'sweep');
  await slide(p, press);
  assert.equal(await p.locator(root).getAttribute('data-curl-hit'), 'true');
  const path = await trail(p);
  assert.ok(path.split(' ').length > 50);
  await observe?.(lane ? 'star-in-the-ring' : 'acorn-in-the-ring');
  await tap(p, press, 'keep');
  return path;
}
export const curlStone = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(p) {
    await p
      .locator(root + '[data-curl-phase="ready"][data-curl-lane="0"]')
      .waitFor();
  },
  async wrong(p, press, observe) {
    await slide(p, press);
    assert.equal(await p.locator(root).getAttribute('data-curl-hit'), 'false');
    const rough = await trail(p);
    await observe?.('short-on-rough-ice');
    await tap(p, press, 'reset');
    assert.equal(
      await p.locator('[data-curl-trail="previous"]').getAttribute('points'),
      rough,
    );
  },
  async first(p, press, observe) {
    records.set(p, await successful(p, press, 0, observe));
  },
  async finish(p, press, observe) {
    const paths = [records.get(p), await successful(p, press, 1, observe)];
    await p.locator(root + '[data-curl-phase="lodge"]').waitFor();
    for (let lane = 0; lane < 2; lane++) {
      await tap(p, press, lane ? 'second' : 'first');
      assert.equal(await trail(p), paths[lane]);
      assert.equal(
        await p
          .locator(
            '[data-curl-card="' + lane + '"] [data-curl-trail="current"]',
          )
          .getAttribute('points'),
        paths[lane],
      );
      await tap(p, press, 'back');
      assert.ok((await trail(p)).length < paths[lane].length);
      await tap(p, press, 'next');
      assert.equal(await trail(p), paths[lane]);
    }
    await observe?.('my-two-ice-trails');
  },
};
