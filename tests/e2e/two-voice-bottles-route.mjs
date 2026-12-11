import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-duet-story]';
const action = (k) => '[data-duet-action="' + k + '"]';
const play = (k) => '[data-duet-play="' + k + '"]';
const memory = new WeakMap();
async function setWater(page, press, to) {
  const current = Number(
    await page.locator(root).getAttribute('data-duet-water'),
  );
  for (let i = 0; i < Math.abs(to - current) / 100; i++)
    await press(page.locator(action(to > current ? 'pour' : 'drain')));
  assert.equal(
    Number(await page.locator('[data-duet-water-paint]').getAttribute('y')),
    126 - 0.085 * to,
  );
}
async function signal(page, voice, water) {
  const hz = Number(
    await page
      .locator('[data-duet-wave="' + voice + '"]')
      .getAttribute('data-duet-hz'),
  );
  const expected =
    voice === 'whistle'
      ? 300 * Math.sqrt(900 / (1000 - water))
      : 740 / Math.sqrt(1 + water / 420);
  assert.ok(Math.abs(expected - hz) < 0.001);
  const perch = page.locator('[data-duet-perch="' + voice + '"]');
  assert.equal(await perch.getAttribute('data-duet-match'), 'true');
  return { water, hz, feet: await perch.getAttribute('data-duet-feet') };
}
async function tune(page, press, stage, observe) {
  const harbour = await atStoryHarbour(page);
  const expected =
    stage === 0
      ? harbour
        ? [700, 800]
        : [800, 700]
      : harbour
        ? [200, 100]
        : [100, 200];
  const out = {};
  for (const [i, voice] of ['whistle', 'chime'].entries()) {
    await setWater(page, press, expected[i]);
    await press(page.locator(play(voice)));
    out[voice] = await signal(page, voice, expected[i]);
  }
  await observe?.(stage ? 'opposite-evening-pitches' : 'morning-pond-friends');
  await press(page.locator(action('keep')));
  return out;
}
export const twoVoiceBottles = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(p) {
    await p
      .locator(root + '[data-duet-final="false"][data-duet-scene="0"]')
      .waitFor();
    assert.equal(await p.locator(root).getAttribute('data-duet-water'), '400');
  },
  async wrong(p, f, observe) {
    await f(p.locator(action('keep')));
    assert.equal(
      await p.locator(root).getAttribute('data-duet-notice'),
      'missing',
    );
    await f(p.locator(play('whistle')));
    assert.equal(
      await p.locator(root).getAttribute('data-duet-notice'),
      'addHint',
    );
    await observe?.('bird-below-its-window');
  },
  async first(p, f, observe) {
    memory.set(p, await tune(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const scores = [memory.get(p), await tune(p, f, 1, observe)];
    await p.locator(root + '[data-duet-final="true"]').waitFor();
    for (const [index, pair] of scores.entries()) {
      await f(p.locator('[data-duet-picture="' + index + '"]'));
      for (const voice of ['whistle', 'chime']) {
        await f(p.locator('[data-duet-recall="' + voice + '"]'));
        assert.equal(
          Number(await p.locator(root).getAttribute('data-duet-water')),
          pair[voice].water,
        );
        assert.deepEqual(
          await signal(p, voice, pair[voice].water),
          pair[voice],
        );
      }
    }
    await observe?.('two-personal-pond-duets');
  },
};
