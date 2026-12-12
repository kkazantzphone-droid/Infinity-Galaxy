import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-marit-story]',
  btn = (k) => '[data-marit-action="' + k + '"]',
  hit = (p, f, k) => f(p.locator(btn(k))),
  memo = new WeakMap();
const snap = (p) =>
  p.locator(root).evaluate((n) => ({
    lamp: n.dataset.maritLamp,
    spread: +n.dataset.maritSpread,
    window: +n.dataset.maritWindowY,
    centre: +n.dataset.maritCentre,
    ready: n.dataset.maritReady === 'true',
    hits: +n.dataset.maritHits,
    closed: n.dataset.maritShutter === 'true',
    scene: [...n.querySelectorAll('[data-marit-glass]')].map((e) => [
      e.dataset.maritGlass,
      +e.dataset.maritGlassY,
      +e.dataset.maritAngle,
      e.querySelector('polygon').getAttribute('points'),
    ]),
    rays: [...n.querySelectorAll('[data-marit-ray]')].map((e) => [
      e.dataset.maritRay,
      e.dataset.faces,
      e.dataset.lens,
      e.firstElementChild.getAttribute('d'),
      e.dataset.land,
    ]),
    bands: [...n.querySelectorAll('[data-marit-band]')].map((e) =>
      e.getAttribute('d'),
    ),
    wing: n.querySelector('[data-marit-wing]').getAttribute('href').length,
  }));
async function catchLight(p, f) {
  for (let i = 0; i < 12; i++) {
    const s = await snap(p);
    if (s.ready) break;
    await f(p.locator('[data-marit-window]'));
  }
  assert.equal((await snap(p)).ready, true);
}
async function make(p, f, stage, observe) {
  const harbour = await atStoryHarbour(p);
  if (!stage) {
    for (let i = 0; i < (harbour ? 3 : 4); i++) await hit(p, f, 'down');
    await hit(p, f, 'right');
    if (!harbour) await hit(p, f, 'right');
  } else {
    await hit(p, f, 'flip');
    if (!harbour) {
      await hit(p, f, 'gold');
      await hit(p, f, 'right');
      await hit(p, f, 'blue');
      await hit(p, f, 'right');
    }
  }
  const light = await snap(p);
  assert.ok(light.rays.every((r) => r[1] === (stage ? '2,2' : '2')));
  assert.ok(stage ? light.spread < 1e-6 : light.spread > 18);
  await observe?.(stage ? 'rays-gathered-by-lens' : 'six-colours-from-glass');
  await catchLight(p, f);
  const lit = await snap(p);
  assert.equal(lit.hits, 6);
  assert.equal(lit.bands.length, 6);
  assert.ok(lit.wing > 1000);
  await observe?.(stage ? 'moth-pearl-lit' : 'butterfly-spectrum-lit');
  await hit(p, f, 'keep');
  return lit;
}
export const rainbowLanterns = {
  root,
  home: btn('home'),
  replay: btn('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-marit-stage="0"]').waitFor();
    const s = await snap(p);
    assert.equal(s.rays.length, 6);
    assert.equal(s.spread, 0);
    assert.equal(s.ready, false);
  },
  async wrong(p, f, observe) {
    await hit(p, f, 'right');
    const clear = await snap(p);
    assert.ok(clear.rays.every((r) => r[1] === '0'));
    assert.equal(clear.ready, false);
    await observe?.('white-lamp-below-parked-prism');
    await hit(p, f, 'left');
  },
  async first(p, f, observe) {
    memo.set(p, await make(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const pair = [memo.get(p), await make(p, f, 1, observe)];
    await p.locator(root + '[data-marit-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      const picture = p.locator('[data-marit-picture="' + i + '"]');
      await f(picture);
      assert.deepEqual(await snap(p), pair[i]);
      await hit(p, f, 'shutter');
      const dark = await snap(p);
      assert.deepEqual(dark.rays, []);
      assert.deepEqual(dark.bands, []);
      await hit(p, f, 'shutter');
      assert.deepEqual(await snap(p), pair[i]);
      await hit(p, f, 'left');
      assert.notDeepEqual((await snap(p)).rays, pair[i].rays);
      await f(picture);
      assert.deepEqual(await snap(p), pair[i]);
    }
    await observe?.('two-working-stained-glass-lanterns');
  },
};
