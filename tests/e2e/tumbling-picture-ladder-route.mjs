import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-ladder-root]';
const action = (id) => '[data-ladder-action="' + id + '"]';
const go = (page, press, id) => press(page.locator(action(id)));
const phase = (page, id) =>
  page.locator(root + '[data-phase="' + id + '"]').waitFor();
const kept = new WeakMap();

function knob(i, fraction) {
  const s = i % 2 ? -1 : 1,
    angle = Math.PI * fraction;
  const y = 106 + i * 60 - 60 * Math.cos(angle) + 3 * Math.sin(angle);
  const z = s * (3 + 60 * Math.sin(angle) + 3 * Math.cos(angle));
  return [379 + 0.78 * z, y - 0.15 * z];
}

async function tipCorner(page, forward, delta, cancel = false) {
  const toy = page.locator(root + ' [data-ladder-toy]').first();
  await toy.scrollIntoViewIfNeeded();
  const points = [0, 0.28, 0.66, 1].map((t) => {
    const [x, y] = knob(forward ? 0 : 3, forward ? delta * t : 1 - delta * t);
    return [x + 3, y - 2];
  });
  const positions = await toy.evaluate(
    (el, pts) =>
      pts.map(([x, y]) => {
        const q = new window.DOMPoint(x, y).matrixTransform(el.getScreenCTM());
        return { x: q.x, y: q.y };
      }),
    points,
  );
  const touch = await page.evaluate(() => window.navigator.maxTouchPoints > 0);
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  try {
    if (cdp)
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [positions[0]],
      });
    else {
      await page.mouse.move(positions[0].x, positions[0].y);
      await page.mouse.down();
    }
    for (const q of positions.slice(1)) {
      if (cdp)
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [q],
        });
      else await page.mouse.move(q.x, q.y);
    }
    if (cdp)
      await cdp.send('Input.dispatchTouchEvent', {
        type: cancel ? 'touchCancel' : 'touchEnd',
        touchPoints: [],
      });
    else await page.mouse.up();
  } finally {
    if (cdp) await cdp.detach();
  }
}

async function drawn(toy) {
  return toy.locator('[data-ladder-block]').evaluateAll((els) =>
    els
      .map((el) => ({
        block: +el.dataset.ladderBlock,
        fraction: +el.dataset.fraction,
        face: el.dataset.face,
        picture: el.dataset.picture,
        corners: el.querySelector('[data-ladder-patch]').getAttribute('d'),
        ink: [...el.querySelectorAll('[data-ladder-cloth]')].map((e) => [
          e.dataset.ladderCloth,
          e.querySelectorAll('path')[1].getAttribute('stroke'),
        ]),
      }))
      .sort((a, b) => a.block - b.block),
  );
}

async function catchPicture(page, press, first, observe) {
  const harbour = await atStoryHarbour(page),
    project = harbour === first ? 'garden' : 'harbour';
  const working = page.locator(root);
  if ((await working.getAttribute('data-project')) !== project)
    await press(page.locator('[data-ladder-project="' + project + '"]'));
  const forward = (project === 'garden') === harbour,
    stop = first ? 1 : 2,
    angle = harbour === first ? 0.35 : 0.67;
  await press(page.locator('[data-ladder-select="' + stop + '"]'));
  await go(page, press, angle === 0.35 ? 'short' : 'deep');
  if (((await working.getAttribute('data-direction')) === '1') !== forward)
    await go(page, press, 'reverse');
  if (press === keyboardPress) await go(page, press, 'tip');
  else await tipCorner(page, forward, 0.43);
  const manual = await page.evaluate(
    () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
  );
  if (manual)
    for (
      let i = 0;
      i < 20 && (await working.getAttribute('data-phase')) === 'running';
      i++
    )
      await go(page, press, 'step');
  await phase(page, 'caught');
  const progress = +(await working.getAttribute('data-progress'));
  assert.ok(Math.abs(progress - stop - angle) < 0.001);
  const boards = await drawn(working.locator('[data-ladder-toy]').first());
  assert.equal(boards.length, 4);
  for (const [i, b] of boards.entries())
    assert.ok(
      Math.abs(b.fraction - Math.max(0, Math.min(1, progress - i))) < 0.001,
    );
  await observe?.(project + '-caught-by-the-ribbons');
  await go(page, press, 'keep');
  return { project, progress, boards };
}

export const pictureLadder = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await phase(page, 'ready');
    assert.equal(await page.locator(root).getAttribute('data-progress'), '0');
  },
  async wrong(page, press, observe) {
    const working = page.locator(root),
      orig = await drawn(working.locator('[data-ladder-toy]').first());
    if (press === keyboardPress) {
      await go(page, press, 'reverse');
      await go(page, press, 'reverse');
    } else {
      if (await page.evaluate(() => window.navigator.maxTouchPoints > 0))
        await tipCorner(page, true, 0.38, true);
      await tipCorner(page, true, 0.07);
    }
    await phase(page, 'ready');
    assert.deepEqual(
      await drawn(working.locator('[data-ladder-toy]').first()),
      orig,
    );
    await observe?.('ladder-before-a-complete-tip');
  },
  async first(page, press, observe) {
    kept.set(page, await catchPicture(page, press, true, observe));
  },
  async finish(page, press, observe) {
    const gifts = [
      kept.get(page),
      await catchPicture(page, press, false, observe),
    ];
    await phase(page, 'fair');
    for (const g of gifts) {
      const card = page.locator('[data-ladder-kept="' + g.project + '"]');
      assert.equal(+(await card.getAttribute('data-progress')), g.progress);
      assert.deepEqual(await drawn(card), g.boards);
      await press(card);
      const close = page.locator('[data-ladder-loupe="' + g.project + '"]');
      assert.deepEqual(await drawn(close), g.boards);
      await go(page, press, 'release');
      await go(page, press, 'now');
      await go(page, press, 'restore');
      assert.deepEqual(await drawn(close), g.boards);
      await observe?.(g.project + '-my-catch');
      await go(page, press, 'both');
    }
    await observe?.('two-personal-ladders');
  },
};
