import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-moa-story]',
  btn = (k) => '[data-moa-action="' + k + '"]',
  hit = (p, f, k) => f(p.locator(btn(k))),
  mem = new WeakMap();
const snap = (p) =>
  p.locator(root).evaluate((n) => ({
    bird: n.dataset.moaBird,
    stage: +n.dataset.moaStage,
    angle: +n.dataset.moaAngle,
    dip: n.dataset.moaDip === 'true',
    rise: n.dataset.moaRise === 'true',
    flourish: n.dataset.moaFlourish === 'true',
    cams: [...n.querySelectorAll('[data-moa-cam]')].map((e) => [
      e.dataset.shape,
      +e.dataset.hole,
      +e.dataset.phase,
    ]),
    feet: [...n.querySelectorAll('[data-moa-foot]')].map(
      (e) => +e.getAttribute('y') + 6,
    ),
    contacts: [...n.querySelectorAll('[data-moa-contact]')].map(
      (e) => +e.getAttribute('cy'),
    ),
    heads: [...n.querySelectorAll('[data-moa-head],[data-moa-tail]')].map(
      (e) => [
        e.getAttribute('href').length,
        +e.getAttribute('y'),
        e.getAttribute('transform'),
      ],
    ),
  }));
const art = (s) => ({
  cams: s.cams,
  feet: s.feet,
  heads: s.heads,
  angle: s.angle,
});
function contact(s) {
  assert.deepEqual(s.feet, s.contacts);
  assert.ok(s.heads.every((e) => e[0] > 1000));
}
async function run(p, f, stage, observe) {
  const harbour = await atStoryHarbour(p);
  await hit(p, f, 'head');
  if (harbour && !stage) await hit(p, f, 'hole');
  else if (!harbour && !stage) {
    await hit(p, f, 'oval');
    await hit(p, f, 'hole');
    await hit(p, f, 'hole');
  }
  if (stage) {
    await hit(p, f, 'tail');
    await hit(p, f, 'hole');
    await hit(p, f, 'phase');
    if (!harbour) await hit(p, f, 'oval');
  }
  for (let i = 0; i < 17; i++) {
    const s = await snap(p);
    contact(s);
    if (await p.locator(btn('keep')).isEnabled()) break;
    await hit(p, f, harbour ? 'spin' : 'back');
    if (i === 2)
      await observe?.(stage ? 'opposed-cams-in-motion' : 'hen-follower-on-cam');
  }
  const final = await snap(p);
  assert.ok(final.dip && final.rise);
  if (stage) assert.ok(final.flourish);
  assert.ok(await p.locator(btn('keep')).isEnabled());
  await observe?.(
    stage ? 'woodpecker-counter-moving-tail' : 'hen-peck-and-rise',
  );
  await hit(p, f, 'keep');
  return art(final);
}
export const bobbingBirds = {
  root,
  home: btn('home'),
  replay: btn('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-moa-stage="0"]').waitFor();
    const s = await snap(p);
    assert.equal(s.angle, 0);
    assert.equal(s.bird, 'hen');
    contact(s);
  },
  async wrong(p, f, observe) {
    const before = await snap(p);
    await hit(p, f, 'spin');
    const after = await snap(p);
    assert.notDeepEqual(after.feet, before.feet);
    contact(after);
    await hit(p, f, 'back');
    assert.deepEqual(art(await snap(p)), art(before));
    for (let i = 0; i < 8; i++) await hit(p, f, 'spin');
    assert.equal(await p.locator(btn('keep')).isEnabled(), false);
    await observe?.('small-axle-offset-cannot-reach-the-grain');
  },
  async first(p, f, observe) {
    mem.set(p, await run(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const saved = [mem.get(p), await run(p, f, 1, observe)];
    await p.locator(root + '[data-moa-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-moa-picture="' + i + '"]'));
      assert.deepEqual(art(await snap(p)), saved[i]);
      await hit(p, f, 'spin');
      const next = await snap(p);
      contact(next);
      assert.notDeepEqual(next.feet, saved[i].feet);
      await hit(p, f, 'back');
      assert.deepEqual(art(await snap(p)), saved[i]);
    }
    await observe?.('both-original-wooden-birds');
  },
};
