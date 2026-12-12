import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-oskar-story]',
  action = (k) => '[data-oskar-action="' + k + '"]',
  go = (p, f, e) => f(p.locator('[data-oskar-destination="' + e + '"]')),
  button = (p, f, k) => f(p.locator(action(k)));
const histories = new WeakMap();
const snap = (p) =>
  p.locator(root).evaluate((n) => ({
    steps: n.dataset.oskarSteps,
    colours: n.dataset.oskarColours,
    from: n.dataset.oskarFrom,
    foot: [...n.querySelectorAll('[data-oskar-walker]')].map((e) => [
      e.dataset.footX,
      e.dataset.footY,
    ]),
    bulbs: [...n.querySelectorAll('[data-oskar-bridge]')].map((b) => [
      b.dataset.painted,
      [...b.querySelectorAll('[data-oskar-bulb]')].map(
        (x) => x.dataset.oskarBulb,
      ),
    ]),
    art: [...n.querySelectorAll('svg image')].filter(
      (e) => (e.getAttribute('href') || '').length > 1800,
    ).length,
  }));
async function walk(p, f, stage, observe) {
  const harbour = await atStoryHarbour(p),
    edges = stage
      ? harbour
        ? [0, 1, 3, 4, 5, 2]
        : [2, 5, 4, 3, 1, 0]
      : harbour
        ? [1, 0, 2, 3]
        : [2, 0, 1, 3],
    inks = harbour ? ['honey', 'mint', 'berry'] : ['berry', 'mint', 'honey'];
  for (const [i, e] of edges.entries()) {
    const ink = inks[i % 3];
    await f(p.locator('[data-oskar-ink="' + ink + '"]'));
    await go(p, f, e);
    const v = await snap(p);
    assert.deepEqual(v.steps, edges.slice(0, i + 1).join(','));
    assert.equal(v.bulbs[e][0], ink);
    assert.ok(v.bulbs[e][1].every(Boolean));
  }
  const complete = await snap(p);
  assert.ok(complete.art >= 6);
  await observe?.(
    stage ? 'creek-lanterns-in-child-order' : 'windmill-bay-fully-lit',
  );
  await button(p, f, 'keep');
  return complete;
}
export const bridgeLanternWalk = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-oskar-stage="0"]').waitFor();
    const empty = await snap(p);
    assert.equal(empty.steps, '');
    assert.equal(empty.from, '2');
  },
  async wrong(p, f, observe) {
    await go(p, f, 3);
    assert.equal(
      await p.locator(root).getAttribute('data-oskar-stuck'),
      'true',
    );
    assert.equal((await snap(p)).steps, '3');
    await observe?.('lanterns-at-the-early-dead-end');
    await button(p, f, 'undo');
    assert.equal((await snap(p)).steps, '');
  },
  async first(p, f, observe) {
    histories.set(p, await walk(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const pair = [histories.get(p), await walk(p, f, 1, observe)];
    await p.locator(root + '[data-oskar-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-oskar-picture="' + i + '"]'));
      assert.deepEqual(await snap(p), pair[i]);
      await button(p, f, 'begin');
      assert.equal((await snap(p)).steps, '');
      for (const [k, e] of pair[i].steps.split(',').entries()) {
        await button(p, f, 'forward');
        const s = await snap(p);
        assert.equal(s.steps.split(',')[k], e);
        assert.deepEqual(s.bulbs[+e], pair[i].bulbs[+e]);
      }
      assert.deepEqual(await snap(p), pair[i]);
      await button(p, f, 'back');
      assert.notDeepEqual(await snap(p), pair[i]);
    }
    await observe?.('both-personal-lantern-walks');
  },
};
