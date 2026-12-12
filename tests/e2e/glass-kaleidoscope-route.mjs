import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-scope-board]',
  action = (k) => '[data-scope-action="' + k + '"]',
  hit = (p, f, k) => f(p.locator(action(k)));
const disk = (p) => p.locator(root + ' [data-scope-rosette]').first();
const memory = new WeakMap();
const pattern = (rose) =>
  rose.evaluate((el) => ({
    sectors: Number(el.dataset.scopeSectors),
    glass: [
      ...el
        .querySelector('[data-scope-reflection="0"]')
        .querySelectorAll('[data-scope-piece]'),
    ].map((g) => [
      g.dataset.scopeCut,
      g.getAttribute('transform'),
      g.querySelector('image').getAttribute('width'),
    ]),
    handedness: [...el.querySelectorAll('[data-scope-reflection]')].map(
      (g) => g.dataset.scopeSign,
    ),
    gap: Number(el.dataset.scopeGap),
  }));
async function contact(p, f, face, observe) {
  const fresh = await atStoryHarbour(p);
  if (!fresh) await hit(p, f, 'collar');
  await hit(p, f, 'piece1');
  await hit(p, f, 'out');
  if (face) await hit(p, f, 'out');
  if (fresh !== Boolean(face)) await hit(p, f, 'tint');
  await hit(p, f, 'piece0');
  if (fresh) await hit(p, f, 'out');
  else await hit(p, f, 'in');
  const rose = disk(p),
    before = await pattern(rose);
  for (
    let i = 0;
    i < 10 && (await rose.getAttribute('data-scope-joined')) !== 'true';
    i++
  )
    await hit(p, f, face ? 'down' : 'up');
  assert.equal(await rose.getAttribute('data-scope-joined'), 'true');
  const kept = await pattern(rose);
  assert.ok(kept.gap < 1.71);
  assert.notDeepEqual(kept.glass, before.glass);
  assert.equal(
    kept.handedness.join(''),
    Array.from({ length: kept.sectors }, (_, i) => (i % 2 ? '-1' : '1')).join(
      '',
    ),
  );
  await observe?.(face ? 'blue-wing-seam' : 'red-petal-seam');
  await hit(p, f, 'hang');
  return kept;
}
export const kaleidoscope = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(p) {
    await p
      .locator(root + '[data-scope-face="0"][data-scope-hint="start"]')
      .waitFor();
    assert.equal(await disk(p).getAttribute('data-scope-sectors'), '6');
  },
  async wrong(p, f, observe) {
    const before = await pattern(disk(p));
    await hit(p, f, 'hang');
    assert.equal(await p.locator(root).getAttribute('data-scope-hint'), 'gap');
    assert.deepEqual(await pattern(disk(p)), before);
    assert.ok(before.gap > 1.7);
    await observe?.('two-gold-tips-apart');
  },
  async first(p, f, observe) {
    memory.set(p, await contact(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const layouts = [memory.get(p), await contact(p, f, 1, observe)];
    assert.notDeepEqual(layouts[0].glass, layouts[1].glass);
    await p.locator(root + '[data-scope-done="true"]').waitFor();
    assert.equal(await p.locator('[data-scope-window]').count(), 2);
    for (let i = 0; i < 2; i++) {
      await hit(p, f, i ? 'second' : 'first');
      await hit(p, f, 'zoom');
      const rose = p.locator(
        '[data-scope-window="' + i + '"] [data-scope-rosette]',
      );
      assert.deepEqual(await pattern(rose), layouts[i]);
      await hit(p, f, 'sun');
      assert.equal(await rose.getAttribute('data-scope-spin'), '15');
      assert.deepEqual(await pattern(rose), layouts[i]);
      await hit(p, f, 'zoom');
    }
    await observe?.('two-glasshouse-windows');
  },
};
