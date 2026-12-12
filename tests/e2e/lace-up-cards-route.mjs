import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-lace-root]';
const action = (name) => '[data-lace-action="' + name + '"]';
const use = (page, press, name) => press(page.locator(action(name)));
const firstCard = new WeakMap();

async function state(page, phase) {
  await page.locator(root + '[data-phase="' + phase + '"]').waitFor();
}

async function stitches(card) {
  return card.locator('[data-lace-span]').evaluateAll((spans) =>
    spans
      .map((span) => {
        const ink = span.querySelector('[data-lace-ink]');
        return {
          index: Number(span.dataset.laceSpan),
          from: Number(span.dataset.from),
          to: Number(span.dataset.to),
          face: span.dataset.face,
          path: ink.getAttribute('d'),
          ink: window.getComputedStyle(ink).stroke,
        };
      })
      .sort((a, b) => a.index - b.index),
  );
}

async function chooseHole(page, press, hole) {
  const game = page.locator(root);
  for (let n = 0; n < 7; n++) {
    if (Number(await game.getAttribute('data-selected')) === hole) return;
    await use(page, press, 'next');
  }
  assert.fail('Could not select open hole ' + hole);
}

async function dragPicturedGuide(page, card) {
  await card.scrollIntoViewIfNeeded();
  const [start, end] = await card.locator('[data-lace-guide]').evaluate((g) => {
    const arrow = g.querySelector('path:last-child');
    const tip = arrow.getPointAtLength(arrow.getTotalLength() / 2);
    return [new window.DOMPoint(0, 0), tip].map((pt) => {
      const { x, y } = pt.matrixTransform(g.getScreenCTM());
      return { x, y };
    });
  });
  const touch = await page.evaluate(() => window.navigator.maxTouchPoints > 0);
  const session = touch ? await page.context().newCDPSession(page) : null;
  try {
    if (session)
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [start],
      });
    else {
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
    }
    for (const fraction of [0.45, 1]) {
      const point = {
        x: start.x + (end.x - start.x) * fraction,
        y: start.y + (end.y - start.y) * fraction,
      };
      if (session)
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [point],
        });
      else await page.mouse.move(point.x, point.y);
    }
    if (session)
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    else await page.mouse.up();
  } finally {
    if (session) await session.detach();
  }
}

async function tail(card) {
  return card.locator('[data-lace-tip]').evaluateAll((tips) =>
    tips.map((t) => {
      const p = t.parentElement.querySelector(
        '[data-lace-leader] [data-lace-ink]',
      );
      return [
        t.getAttribute('transform'),
        t.firstElementChild.getAttribute('transform'),
        p.getAttribute('d'),
        p.getAttribute('stroke'),
      ];
    }),
  );
}

async function sew(page, press, first, observe) {
  const harbour = await atStoryHarbour(page);
  const animal = first === harbour ? 'butterfly' : 'turtle';
  const ink =
    animal === 'butterfly'
      ? harbour
        ? 'teal'
        : 'gold'
      : harbour
        ? 'berry'
        : 'teal';
  const route =
    animal === 'butterfly'
      ? harbour
        ? [0, 1, 3, 5, 2]
        : [0, 4, 2, 6, 1, 3]
      : harbour
        ? [0, 4, 2, 6, 1]
        : [0, 1, 3, 5, 2];
  await use(page, press, animal);
  await page.locator(root + '[data-animal="' + animal + '"]').waitFor();
  await use(page, press, ink);
  const card = page.locator('[data-lace-work]');
  for (let i = 1; i < route.length; i++) {
    await state(page, 'thread');
    await chooseHole(page, press, route[i]);
    const direct = i === 1 && press !== keyboardPress;
    if (direct) await dragPicturedGuide(page, card);
    else await use(page, press, 'through');
    await state(page, 'turn');
    if (direct) await dragPicturedGuide(page, card);
    else await use(page, press, 'flip');
    await state(page, 'pull');
    if (i === 1) await observe?.(animal + '-reverse-loop');
    await use(page, press, 'pull');
    await state(page, 'thread');
  }
  assert.ok(await page.locator(action('keep')).isEnabled());
  const byFace = {};
  const tails = {};
  for (let turn = 0; turn < 2; turn++) {
    const face = await page.locator(root).getAttribute('data-face');
    byFace[face] = await stitches(card);
    tails[face] = await tail(card);
    await use(page, press, 'flip');
  }
  const joined = Object.values(byFace)
    .flat()
    .sort((a, b) => a.index - b.index);
  assert.equal(joined.length, route.length - 1);
  assert.deepEqual(
    joined.map((s) => s.from),
    route.slice(0, -1),
  );
  assert.deepEqual(
    joined.map((s) => s.to),
    route.slice(1),
  );
  assert.deepEqual(
    joined.map((s) => s.face),
    joined.map((_, i) => (i % 2 ? 'back' : 'front')),
  );
  assert.ok(joined.every((s) => s.path && s.ink !== 'none'));
  await observe?.(animal + '-personal-stitches');
  await use(page, press, 'keep');
  return { animal, byFace, tails };
}

export const laceCards = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await state(page, 'thread');
    assert.equal(await page.locator(root).getAttribute('data-kept'), '');
    assert.equal(await page.locator(root).getAttribute('data-face'), 'front');
    assert.equal((await stitches(page.locator('[data-lace-work]'))).length, 0);
  },
  async wrong(page, press, observe) {
    const card = page.locator('[data-lace-work]');
    assert.ok(await page.locator(action('keep')).isDisabled());
    const savedTouch =
      !(await atStoryHarbour(page)) &&
      (await page.evaluate(() => window.navigator.maxTouchPoints > 0));
    if (savedTouch) {
      await card.scrollIntoViewIfNeeded();
      const point = await card
        .locator('[data-lace-hole="2"]')
        .evaluate((hole) => {
          const centre = new window.DOMPoint(
            hole.cx.baseVal.value,
            hole.cy.baseVal.value,
          ).matrixTransform(hole.getScreenCTM());
          return { x: centre.x, y: centre.y - 19 };
        });
      const session = await page.context().newCDPSession(page);
      try {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [point],
        });
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        });
      } finally {
        await session.detach();
      }
      await card.locator('[data-lace-loop][data-to="2"]').waitFor();
    } else await use(page, press, 'through');
    await state(page, 'turn');
    await use(page, press, 'flip');
    await state(page, 'pull');
    assert.ok(await page.locator(action('keep')).isDisabled());
    await observe?.('unfinished-loop');
    await use(page, press, 'undo');
    await state(page, 'thread');
    assert.deepEqual(await stitches(card), []);
  },
  async first(page, press, observe) {
    firstCard.set(page, await sew(page, press, true, observe));
  },
  async finish(page, press, observe) {
    const cards = [firstCard.get(page), await sew(page, press, false, observe)];
    await state(page, 'ready');
    await use(page, press, 'gate');
    await state(page, 'gate');
    await observe?.('both-signs-on-gate');
    for (const { animal, byFace, tails } of cards) {
      const card = page.locator('[data-lace-picture="' + animal + '"]');
      assert.deepEqual(await stitches(card), byFace.front);
      assert.deepEqual(await tail(card), tails.front);
      await use(page, press, 'watch-' + animal);
      assert.deepEqual(await stitches(card), byFace.back);
      assert.deepEqual(await tail(card), tails.back);
      await use(page, press, 'zoom');
      assert.deepEqual(
        await stitches(page.locator('[data-lace-zoom="' + animal + '"]')),
        byFace.back,
      );
      assert.deepEqual(
        await tail(page.locator('[data-lace-zoom="' + animal + '"]')),
        tails.back,
      );
      await use(page, press, 'both');
    }
  },
};
