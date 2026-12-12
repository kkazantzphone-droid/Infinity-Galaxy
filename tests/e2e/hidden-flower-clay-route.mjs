import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-clay-root]';
const action = (name) => '[data-clay-action="' + name + '"]';
const use = (page, press, name) => press(page.locator(action(name)));
const phase = (page, name) =>
  page.locator(root + '[data-phase="' + name + '"]').waitFor();
const recorded = new WeakMap();

async function trace(page, field, points) {
  await field.scrollIntoViewIfNeeded();
  const screen = await field.evaluate((el, path) => {
    const m = el.getScreenCTM();
    return path.map(([x, y]) => {
      const position = new window.DOMPoint(x, y).matrixTransform(m);
      return { x: position.x, y: position.y };
    });
  }, points);
  const touch = await page.evaluate(() => window.navigator.maxTouchPoints > 0);
  const session = touch ? await page.context().newCDPSession(page) : null;
  try {
    if (session)
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [screen[0]],
      });
    else {
      await page.mouse.move(screen[0].x, screen[0].y);
      await page.mouse.down();
    }
    for (const point of screen.slice(1)) {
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

async function patches(face) {
  return face.locator('[data-clay-patch]').evaluateAll((patches) =>
    patches.map((p) => ({
      id: p.dataset.clayPatch,
      ink: p.dataset.ink,
      vertices: p.getAttribute('points'),
    })),
  );
}

async function chooseGift(page, press, first) {
  const gift = (await atStoryHarbour(page)) === first ? 'ladybird' : 'daisy';
  if ((await page.locator(root).getAttribute('data-gift')) !== gift)
    await use(page, press, gift);
  return gift;
}

async function cut(page, press, side) {
  if (press === keyboardPress) {
    await use(page, press, 'pull');
    await use(page, press, 'pull');
  } else {
    const field = page.locator('[data-clay-stage]');
    const grip = field.locator('[data-clay-grip="' + side + '"]');
    const [x, y] = await grip.evaluate((el) => [
      el.cx.baseVal.value,
      el.cy.baseVal.value,
    ]);
    await trace(page, field, [
      [x + 2, y - 2],
      [x + 2, y + 22],
      [x + 2, y + 74],
      [x + 2, y + 129],
    ]);
  }
  await phase(page, 'slice');
}

async function makeGift(page, press, first, observe) {
  const gift = await chooseGift(page, press, first),
    field = page.locator('[data-clay-stage]');
  await use(page, press, 'rods');
  await phase(page, 'rods');
  if (!first) await use(page, press, 'next');
  await use(page, press, 'ink');
  await use(page, press, first ? 'long' : 'short');
  await use(page, press, first ? 'left' : 'right');
  await use(page, press, 'cut');
  await phase(page, 'cut');
  await use(page, press, first ? 'tiltR' : 'tiltL');
  await cut(page, press, first ? 'cutter' : 'cutter-left');
  const face = await patches(field.locator('[data-clay-face="slice"]'));
  assert.ok(face.length >= 2);
  assert.deepEqual(
    await patches(field.locator('[data-clay-face="stump"]')),
    face,
  );
  await use(page, press, 'match');
  assert.equal(
    await field.locator('[data-clay-pair]').getAttribute('data-match'),
    '1',
  );
  await use(page, press, 'apart');
  await observe?.(gift + '-matching-colours');
  await use(page, press, 'keep');
  return { gift, face };
}

export const hiddenFlowerClay = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(page) {
    await phase(page, 'cut');
    assert.equal(await page.locator(root).getAttribute('data-progress'), '-50');
  },
  async wrong(page, press, observe) {
    await chooseGift(page, press, true);
    for (let i = 0; i < 5; i++) await use(page, press, 'far');
    assert.equal(await page.locator(root).getAttribute('data-depth'), '110');
    await cut(page, press, 'cutter');
    assert.equal(
      await page.locator('[data-clay-face="slice"] [data-clay-patch]').count(),
      0,
    );
    assert.ok(await page.locator(action('keep')).isDisabled());
    await observe?.('blank-cut-beyond-coloured-rods');
    await use(page, press, 'edit');
    for (let i = 0; i < 5; i++) await use(page, press, 'near');
  },
  async first(page, press, observe) {
    recorded.set(page, await makeGift(page, press, true, observe));
  },
  async finish(page, press, observe) {
    const gifts = [
      recorded.get(page),
      await makeGift(page, press, false, observe),
    ];
    await phase(page, 'ready');
    await use(page, press, 'show');
    await phase(page, 'garden');
    for (const { gift, face } of gifts) {
      assert.deepEqual(
        await patches(page.locator('[data-clay-display="' + gift + '"]')),
        face,
      );
      await use(page, press, gift);
      assert.deepEqual(
        await patches(page.locator('[data-clay-face="slice"]')),
        face,
      );
      assert.deepEqual(
        await patches(page.locator('[data-clay-face="stump"]')),
        face,
      );
      await use(page, press, 'match');
      assert.equal(
        await page.locator('[data-clay-pair]').getAttribute('data-match'),
        '1',
      );
      await observe?.(gift + '-joined-again');
      await use(page, press, 'both');
    }
    await observe?.('both-personal-badges');
  },
};
