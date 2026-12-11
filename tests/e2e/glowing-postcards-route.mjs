import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-glowing-postcards]';
const action = (name) => '[data-post-action="' + name + '"]';
const use = (p, press, name) => press(p.locator(action(name)));
const journeys = new WeakMap();
const upper = ['seed', 'leaf', 'moon', 'lamp'];
const lower = ['seed', 'bell', 'acorn', 'lamp'];

async function state(p) {
  return p.locator(root).evaluate((b) => ({
    card: b.dataset.postCard,
    stage: b.dataset.postStage,
    connected: b.dataset.postConnected === 'true',
    closed: b.dataset.postClosed === 'true',
    earned: b.dataset.postEarned === 'true',
    forward: b.dataset.postForward === 'true',
    lit: b.dataset.postLit === 'true',
    note: b.dataset.postNote,
    count: Number(b.dataset.postCount),
  }));
}

async function copper(area) {
  return area.locator('[data-post-strip]').evaluateAll((pieces) =>
    pieces.map((piece) => {
      const path = piece.matches('polyline,path')
        ? piece
        : piece.querySelector('polyline,path');
      return path?.getAttribute('points') || path?.getAttribute('d');
    }),
  );
}

async function pad(p, press, name) {
  if (press === keyboardPress) await use(p, press, name);
  else await press(p.locator('[data-foil-pad="' + name + '"]'));
}

async function wire(p, press, card, path, observe) {
  const opening = await state(p);
  assert.equal(opening.card, card);
  assert.equal(opening.count, 0);
  for (const [i, id] of path.entries()) {
    await pad(p, press, id);
    const now = await state(p);
    assert.equal(now.count, i);
    assert.equal(now.connected, i === path.length - 1);
    assert.equal(now.lit, false);
  }
  const actual = await copper(p.locator(root));
  assert.equal(actual.length, 3);
  assert.ok(actual.every(Boolean));
  await use(p, press, 'flap');
  if (card === 'den') {
    const backwards = await state(p);
    assert.equal(backwards.note, 'backwards');
    assert.equal(backwards.connected, true);
    assert.equal(backwards.lit, false);
    await use(p, press, 'flip');
    assert.deepEqual(await copper(p.locator(root)), actual);
    await use(p, press, 'flap');
  }
  const lit = await state(p);
  assert.ok(lit.closed && lit.forward && lit.lit && lit.earned);
  await observe?.(card + '-with-a-live-copper-path');
  await use(p, press, 'flap');
  const open = await state(p);
  assert.ok(!open.closed && !open.lit && open.earned);
  return actual;
}

export const postcards = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root).waitFor();
    const s = await state(p);
    assert.equal(s.card, 'fireflies');
    assert.equal(s.stage, 'craft');
    assert.equal(s.count, 0);
    assert.ok(!s.closed && !s.connected && !s.lit);
  },
  async wrong(p, press, observe) {
    await use(p, press, 'flap');
    assert.equal((await state(p)).note, 'gap');
    await pad(p, press, 'seed');
    await pad(p, press, 'lamp');
    const tooFar = await state(p);
    assert.equal(tooFar.note, 'long');
    assert.equal(tooFar.count, 0);
    await observe?.('copper-cannot-reach-the-far-pad');
    await pad(p, press, 'seed');
  },
  async first(p, press, observe) {
    const code = p.locator('[data-flight-code]').first();
    const older =
      (await code.count()) > 0 && (await code.textContent()) !== 'IG1-H-0-D';
    const fireflies = await wire(
      p,
      press,
      'fireflies',
      older ? lower : upper,
      observe,
    );
    journeys.set(p, { fireflies, older });
    await use(p, press, 'next');
    const next = await state(p);
    assert.equal(next.card, 'den');
    assert.equal(next.forward, false);
  },
  async finish(p, press, observe) {
    const { fireflies, older } = journeys.get(p);
    const den = await wire(p, press, 'den', older ? upper : lower, observe);
    await use(p, press, 'show');
    assert.equal((await state(p)).stage, 'shop');
    for (const [card, print] of Object.entries({ fireflies, den })) {
      const kept = p.locator('[data-post-keepsake="' + card + '"]');
      assert.deepEqual(await copper(kept), print);
      await use(p, press, 'light-' + card);
      assert.equal(await kept.getAttribute('data-lit'), 'true');
    }
    await observe?.('both-working-personal-cards');
  },
};
