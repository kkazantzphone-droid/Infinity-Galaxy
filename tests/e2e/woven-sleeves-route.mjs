import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-sleeve-story]',
  button = (k) => '[data-sleeve-action="' + k + '"]',
  hit = (p, f, k) => f(p.locator(button(k))),
  kept = new WeakMap();
const snap = (p) =>
  p.locator(root).evaluate((n) => ({
    parcel: n.dataset.sleeveParcelType,
    hoops: [...n.querySelectorAll('[data-sleeve-hoop]')].map((e) => [
      e.dataset.sleeveHoop,
      e.firstElementChild.getAttribute('d'),
    ]),
    length: +n.dataset.sleeveLength,
    radius: +n.dataset.sleeveRadius,
    depth: +n.dataset.sleeveDepth,
    height: +n.dataset.sleeveHeight,
    carried: n.dataset.sleeveCarried === 'true',
    grip: +n.dataset.sleeveGripForce,
    band: n.dataset.sleeveBand,
    mood: n.dataset.sleeveMood,
    parcelY: +n.querySelector('[data-sleeve-object]').dataset.sleeveObjectY,
    tip: +n.querySelector('[data-sleeve-object]').dataset.sleeveObjectTip,
    lines: [...n.querySelectorAll('[data-sleeve-strand]')].map((e) => [
      e.dataset.sleeveStrand,
      e.firstElementChild.getAttribute('d'),
    ]),
    asset: n.querySelector('[data-sleeve-object] image').getAttribute('href')
      .length,
  }));
function material(s) {
  assert.deepEqual(
    s.hoops.map((h) => h[0]),
    ['back', 'back', 'front', 'front'],
  );
  assert.ok(
    Math.abs(Math.hypot(s.length, 2 * Math.PI * 0.85 * s.radius) - 236) <
      0.00001,
  );
  assert.ok(s.lines.length > 22 && s.asset > 4000);
}
async function pack(p, f, stage, observe) {
  const harbour = await atStoryHarbour(p);
  await hit(p, f, 'open');
  await hit(p, f, 'open');
  const wide = await snap(p);
  material(wide);
  for (let i = 0; i < (stage ? (harbour ? 2 : 3) : harbour ? 3 : 4); i++)
    await hit(p, f, 'insideBtn');
  const inside = await snap(p);
  assert.ok(inside.depth >= 66);
  await hit(p, f, 'close');
  await hit(p, f, 'close');
  await hit(p, f, 'close');
  const tight = await snap(p);
  material(tight);
  assert.ok(tight.grip > 0);
  assert.ok(tight.radius < wide.radius);
  assert.ok(tight.length > wide.length);
  assert.notDeepEqual(tight.lines, wide.lines);
  await observe?.('strands-round-the-' + tight.parcel);
  await hit(p, f, 'outside');
  assert.equal((await snap(p)).depth, tight.depth);
  await hit(p, f, 'lift');
  await hit(p, f, 'colour');
  if (!harbour) await hit(p, f, 'colour');
  const up = await snap(p);
  assert.ok(up.carried);
  assert.equal(up.parcelY, 215 - up.height);
  assert.ok(await p.locator(button('keep')).isEnabled());
  await observe?.('carrying-' + up.parcel);
  await hit(p, f, 'keep');
  return up;
}
export const wovenSleeves = {
  root,
  home: button('home'),
  replay: button('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-sleeve-stage="0"]').waitFor();
    const s = await snap(p);
    assert.equal(s.parcel, 'chart');
    assert.equal(s.depth, -14);
    material(s);
  },
  async wrong(p, f, observe) {
    await hit(p, f, 'insideBtn');
    assert.equal((await snap(p)).mood, 'rim');
    await observe?.('chart-caught-at-the-woven-rim');
    await hit(p, f, 'lift');
    const slip = await snap(p);
    assert.equal(slip.mood, 'slip');
    assert.equal(slip.carried, false);
    assert.equal(slip.parcelY, 215);
    assert.ok(slip.height > 0);
    await hit(p, f, 'lower');
    await observe?.('loose-chart-safely-on-the-mat');
  },
  async first(p, f, observe) {
    kept.set(p, await pack(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const pair = [kept.get(p), await pack(p, f, 1, observe)];
    await p.locator(root + '[data-sleeve-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-sleeve-picture="' + i + '"]'));
      assert.deepEqual(await snap(p), pair[i]);
      await hit(p, f, 'lower');
      await hit(p, f, 'open');
      await hit(p, f, 'open');
      await hit(p, f, 'outside');
      const shown = await snap(p);
      assert.ok(shown.depth < pair[i].depth);
      assert.ok(shown.radius > pair[i].radius);
      assert.equal(shown.band, pair[i].band);
      await observe?.('opened-personal-' + shown.parcel);
      await hit(p, f, 'restore');
      assert.deepEqual(await snap(p), pair[i]);
    }
  },
};
