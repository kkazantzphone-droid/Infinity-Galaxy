import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-snowshoe-trail]';
const action = (id) => '[data-trail-action="' + id + '"]';
const firstFriends = new WeakMap();
const friendButton = (who) => (who === 'dormouse' ? 'mouse' : 'bird');
const other = (who) => (who === 'dormouse' ? 'robin' : 'dormouse');
const use = (page, press, id) => press(page.locator(action(id)));

async function state(page) {
  return page.locator(root).evaluate((b) => ({
    phase: b.dataset.trailPhase,
    result: b.dataset.trailNote,
    at: [Number(b.dataset.trailX), Number(b.dataset.trailY)],
    friends: (b.dataset.trailDelivered || '').split(' ').filter(Boolean),
    spread: Number(b.dataset.trailSpread),
  }));
}
export async function prints(page) {
  return page.locator('[data-trail-print]').evaluateAll((nodes) =>
    nodes.map((g) => ({
      id: Number(g.dataset.trailPrint),
      pose: g.getAttribute('transform'),
      depth: Number(g.dataset.trailDepth),
      width: Number(g.dataset.trailSpread),
      sunk: g.dataset.trailSunk === 'true',
    })),
  );
}
export async function walkTo(page, press, who, observe) {
  for (let i = 0; i < 20; i++) {
    const before = await state(page);
    if (before.friends.includes(who)) return;
    await use(page, press, friendButton(who));
    const next = await state(page);
    if (next.result === 'trunks' || next.result === 'sunk') {
      assert.deepEqual(next.at, before.at);
      if (next.result === 'sunk')
        assert.ok((await prints(page)).at(-1).depth > 16);
      await observe?.(who + '-' + next.result);
      await use(page, press, next.result === 'sunk' ? 'widen' : 'narrow');
    } else {
      assert.ok(
        Math.hypot(next.at[0] - before.at[0], next.at[1] - before.at[1]) <=
          70.01,
      );
      const step = (await prints(page)).at(-1);
      assert.ok(step.depth <= 16 && !step.sunk);
    }
  }
  assert.fail('Lio did not reach ' + who + ' in twenty guided steps.');
}
export const snowshoes = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page.locator(root).waitFor();
    const s = await state(page);
    assert.equal(s.phase, 'walk');
    assert.deepEqual(s.at, [309, 285]);
    assert.deepEqual(s.friends, []);
    assert.deepEqual(await prints(page), []);
  },
  async wrong(page, press, observe) {
    await use(page, press, 'mouse');
    const s = await state(page);
    assert.equal(s.result, 'sunk');
    assert.deepEqual(s.at, [309, 285]);
    const tracks = await prints(page);
    assert.equal(tracks.length, 1);
    assert.ok(tracks[0].sunk && tracks[0].depth > 16);
    await observe?.('narrow-shoe-sinks-in-the-powder');
  },
  async first(page, press, observe) {
    const code = page.locator('[data-flight-code]').first();
    const who =
      (await code.count()) > 0 && (await code.textContent()) !== 'IG1-H-0-D'
        ? 'robin'
        : 'dormouse';
    firstFriends.set(page, who);
    await walkTo(page, press, who, observe);
    assert.deepEqual((await state(page)).friends, [who]);
    assert.equal(
      await page
        .locator('[data-trail-friend="' + who + '"]')
        .getAttribute('data-trail-fed'),
      'true',
    );
    await observe?.('first-bun-delivered');
  },
  async finish(page, press, observe) {
    const who = firstFriends.get(page);
    await walkTo(page, press, other(who), observe);
    assert.deepEqual((await state(page)).friends, [who, other(who)]);
    const own = await prints(page);
    assert.ok(own.some((v) => v.width === 0) && own.some((v) => v.width === 1));
    await use(page, press, 'show');
    assert.equal((await state(page)).phase, 'fireside');
    assert.deepEqual(await prints(page), own);
    const mark = async () =>
      Number(await page.locator(root).getAttribute('data-trail-marked'));
    await use(page, press, 'forward');
    assert.equal(await mark(), 0);
    await use(page, press, 'forward');
    assert.equal(await mark(), 1);
    await use(page, press, 'back');
    assert.equal(await mark(), 0);
    await observe?.('both-friends-and-the-original-trail');
  },
};
