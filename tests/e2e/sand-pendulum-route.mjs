import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-sand-pendulum]';
const select = (p, key, value) =>
  p.locator('button[data-pend-' + key + '="' + value + '"]');
const action = (p, name) => select(p, 'action', name);
const activeTrace = (p) =>
  p.locator('[data-pend-scene] [data-pend-trace]:not([data-pend-kept] *)');
const kept = (p, index) =>
  p.locator('[data-pend-kept="' + index + '"] [data-pend-trace]');
export async function pendulumState(p) {
  return p.locator(root).evaluate((el) => ({
    phase: el.dataset.pendPhase,
    clamp: el.dataset.pendClamp,
    u: Number(el.dataset.pendTime),
    open: el.dataset.pendOpen === 'true',
    pull: [Number(el.dataset.pendPullX), Number(el.dataset.pendPullY)],
    nudge: el.dataset.pendNudge,
  }));
}
export async function gate(p, press, open) {
  if ((await pendulumState(p)).open !== open) await press(action(p, 'spout'));
  assert.equal((await pendulumState(p)).open, open);
}
export async function advanceSwing(p, press, end) {
  for (let i = 0; i < 14; i++) {
    const state = await pendulumState(p);
    if (state.u + 0.00001 >= end) return state;
    if (
      end === 1 &&
      state.u > 0.78 &&
      (await p.evaluate(
        () =>
          !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
          !document.querySelector('.infinity-galaxy[data-motion="off"]'),
      ))
    ) {
      await p.locator(root + '[data-pend-time="1"]').waitFor();
      return pendulumState(p);
    }
    await press(action(p, 'step'));
  }
  assert.fail('Manual steps did not reach ' + end);
}
export async function pullCup(p, delta) {
  const scene = p.locator('[data-pend-scene]');
  await scene.scrollIntoViewIfNeeded();
  const [from, to] = await scene.evaluate((svg, [dx, dy]) => {
    const m = svg.getScreenCTM(),
      eye = svg.querySelector('[data-pend-cup]').getScreenCTM();
    const origin = new window.DOMPoint(eye.e, eye.f).matrixTransform(
      m.inverse(),
    );
    return [
      [0, 0],
      [dx, dy],
    ].map(([x, y]) => {
      const xy = new window.DOMPoint(
        origin.x + x,
        origin.y + y,
      ).matrixTransform(m);
      return { x: xy.x, y: xy.y };
    });
  }, delta);
  if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
    const session = await p.context().newCDPSession(p);
    try {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [from],
      });
      try {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [to],
        });
      } finally {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        });
      }
    } finally {
      await session.detach();
    }
  } else {
    await p.mouse.move(from.x, from.y);
    await p.mouse.down();
    try {
      await p.mouse.move(to.x, to.y, { steps: 4 });
    } finally {
      await p.mouse.up();
    }
  }
}
async function useAlternate(p) {
  const code = p.locator('[data-flight-code]');
  return (
    (await code.count()) && (await code.first().textContent()) !== 'IG1-H-0-D'
  );
}
async function stroke(p, press, index) {
  const alt = await useAlternate(p);
  const clamp = index ? (alt ? 'loop' : 'braid') : alt ? 'bow' : 'loop';
  await press(select(p, 'clamp', clamp));
  await press(select(p, 'pull', alt ? 'right' : 'left'));
  await press(select(p, 'nudge', alt ? 'left' : 'right'));
  await gate(p, press, true);
  if (press === keyboardPress) await press(action(p, 'release'));
  else await pullCup(p, alt ? [-9, 6] : [9, -6]);
  await advanceSwing(p, press, 0.32);
  await gate(p, press, false);
  const first = await activeTrace(p).getAttribute('d');
  await advanceSwing(p, press, 0.57);
  assert.equal(
    await activeTrace(p).getAttribute('d'),
    first,
    'A closed spout cannot deposit more sand',
  );
  await gate(p, press, true);
  await advanceSwing(p, press, 1);
  const drawing = await activeTrace(p).getAttribute('d');
  assert.ok(drawing.length > first.length);
  assert.ok(
    (drawing.match(/M/gi) ?? []).length >= 2,
    'Stopping the sand leaves a real gap',
  );
  await press(action(p, 'keep'));
  await kept(p, index).waitFor();
  assert.equal(await kept(p, index).getAttribute('d'), drawing);
  return drawing;
}
export const pendulum = {
  root,
  home: 'button[data-pend-action="home"]',
  replay: 'button[data-pend-action="replay"]',
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-pend-phase="setup"]').waitFor();
    assert.equal((await pendulumState(p)).u, 0);
    assert.equal(await p.locator('[data-pend-kept]').count(), 0);
  },
  async wrong(p, press) {
    await gate(p, press, false);
    await press(action(p, 'release'));
    await advanceSwing(p, press, 0.36);
    await press(action(p, 'catch'));
    const paused = await pendulumState(p);
    assert.equal(paused.phase, 'caught');
    await press(action(p, 'keep'));
    assert.equal(await p.locator('[data-pend-kept]').count(), 0);
    await press(action(p, 'reset'));
    await pendulum.start(p);
  },
  async first(p, press) {
    await stroke(p, press, 0);
  },
  async finish(p, press) {
    const first = await kept(p, 0).getAttribute('d'),
      second = await stroke(p, press, 1);
    assert.notEqual(first, second);
    await press(action(p, 'walk'));
    await p.locator(root + '[data-pend-phase="walk"]').waitFor();
    assert.equal(await kept(p, 0).getAttribute('d'), first);
    assert.equal(await kept(p, 1).getAttribute('d'), second);
  },
};
