import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-loop-story]',
  btn = (k) => '[data-loop-action="' + k + '"]',
  hit = (p, f, k) => f(p.locator(btn(k))),
  previous = new WeakMap();
const snap = (p) =>
  p.locator(root).evaluate((n) => ({
    cut: +n.dataset.loopCut,
    pull: +n.dataset.loopPull,
    half: n.dataset.loopTwist === 'true',
    joined: n.dataset.loopJoined === 'true',
    rings: +n.dataset.loopRingCount,
    blue: n.dataset.loopBlue === 'true',
    seam:
      n
        .querySelector('[data-loop-components]')
        ?.getAttribute('data-loop-components') ?? null,
    markings: [...n.querySelectorAll('[data-loop-mark]')]
      .map((e) => [
        e.parentElement.dataset.loopCell,
        e.parentElement.dataset.loopFace,
        e.dataset.loopMark,
        e.getAttribute('transform'),
      ])
      .sort((a, b) => a.join().localeCompare(b.join())),
    sample: [
      ...n.querySelectorAll(
        '[data-loop-cell="7"] path:first-child,[data-loop-cell="24"] path:first-child',
      ),
    ]
      .map((e) => e.getAttribute('d'))
      .sort(),
  }));
async function cut(p, f, observe) {
  await hit(p, f, 'seal');
  for (let i = 0; i < 8; i++) {
    await hit(p, f, 'wheel');
    if (i === 3) {
      assert.equal((await snap(p)).cut, 0.5);
      await observe?.('opening-lengthwise-at-the-wheel');
    }
  }
  assert.equal((await snap(p)).cut, 1);
}
async function make(p, f, second, observe) {
  const harbour = await atStoryHarbour(p);
  await hit(p, f, harbour ? 'flower' : 'star');
  if (!harbour) await hit(p, f, 'colour');
  if (second) await hit(p, f, 'flip');
  await observe?.(second ? 'turned-paper-end' : 'straight-paper-ends');
  await cut(p, f, observe);
  await hit(p, f, 'tug');
  if (!harbour) await hit(p, f, 'tug');
  const s = await snap(p);
  assert.equal(s.rings, second ? 1 : 2);
  assert.equal(s.seam, second ? '-1,1' : '-1|1');
  assert.ok(s.markings.length >= 3);
  assert.ok(await p.locator(btn('keep')).isEnabled());
  await observe?.(
    second ? 'one-long-arch-garland' : 'two-independent-lantern-rings',
  );
  await hit(p, f, 'keep');
  return s;
}
export const paperLoopGarlands = {
  root,
  home: btn('home'),
  replay: btn('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-loop-stage="0"]').waitFor();
    const s = await snap(p);
    assert.equal(s.half, false);
    assert.equal(s.joined, false);
    assert.equal(s.rings, 0);
  },
  async wrong(p, f, observe) {
    await hit(p, f, 'flip');
    await cut(p, f);
    await hit(p, f, 'tug');
    assert.equal((await snap(p)).rings, 1);
    assert.equal(await p.locator(btn('keep')).isEnabled(), false);
    await observe?.('long-ring-instead-of-two');
    await hit(p, f, 'unroll');
    await hit(p, f, 'flip');
  },
  async first(p, f, observe) {
    previous.set(p, await make(p, f, false, observe));
  },
  async finish(p, f, observe) {
    const saved = [previous.get(p), await make(p, f, true, observe)];
    await p.locator(root + '[data-loop-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-loop-picture="' + i + '"]'));
      assert.deepEqual(await snap(p), saved[i]);
      await hit(p, f, 'before');
      const before = await snap(p);
      assert.equal(before.half, !!i);
      assert.equal(before.rings, 0);
      assert.equal(before.markings.length, saved[i].markings.length);
      await hit(p, f, 'after');
      assert.deepEqual(await snap(p), saved[i]);
      if (i === 1) {
        const offsets = await p.locator('[data-loop-scene]').evaluate((svg) => {
          const arch = svg.querySelector('[data-loop-arch]');
          return [...svg.querySelectorAll('[data-loop-tie]')].map((tie) => {
            const start = tie.getPointAtLength(0);
            let lo = 0,
              hi = arch.getTotalLength();
            for (let step = 0; step < 18; step++) {
              const mid = (lo + hi) / 2;
              if (arch.getPointAtLength(mid).x < start.x) lo = mid;
              else hi = mid;
            }
            return Math.abs(arch.getPointAtLength((lo + hi) / 2).y - start.y);
          });
        });
        assert.equal(offsets.length, 2);
        assert.ok(offsets.every((n) => n < 0.1));
      }
    }
    await observe?.('both-stamped-garlands');
  },
};
