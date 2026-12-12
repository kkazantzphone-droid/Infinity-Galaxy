import { tabBudget } from './story-keyboard.mjs';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

const root = '[data-harbour-chimes]';
const scene = (page) => page.locator('[data-chime-scene]');
const action = (page, name) => page.locator(`[data-chime-action="${name}"]`);
const piece = (page, name) => page.locator(`[data-chime-piece="${name}"]`);
const attr = (page, name) =>
  page.locator(root).getAttribute('data-chime-' + name);
const waitPhase = (page, name) =>
  page.locator(`${root}[data-chime-phase="${name}"]`).waitFor();

async function keyboardPress(control) {
  const name = await control.getAttribute('data-chime-action');
  if (name === 'magnet') {
    await scene(control.page()).press('Space');
    return;
  }
  const limit = await tabBudget(control.page());
  for (let i = 0; i < limit; i++) {
    if (await control.evaluate((el) => document.activeElement === el)) {
      await control.page().keyboard.press('Enter');
      return;
    }
    await control.page().keyboard.press('Tab');
  }
  assert.fail('Tab could not reach ' + control);
}
const clients = new WeakMap();
async function aim(page, press, x) {
  const field = scene(page);
  if (press === keyboardPress) {
    for (let i = 0; i < 16; i++) {
      const current = Number(await attr(page, 'x'));
      if (Math.abs(x - current) <= 3) break;
      await field.press(x > current ? 'ArrowRight' : 'ArrowLeft');
    }
  } else {
    await field.scrollIntoViewIfNeeded();
    const box = await field.boundingBox();
    assert.ok(box?.width && box.height);
    const point = (value) => ({
      x: box.x + (box.width * value) / 100,
      y: box.y + box.height * 0.42,
    });
    const start = point(Number(await attr(page, 'x'))),
      end = point(x);
    if (await page.evaluate(() => globalThis.navigator.maxTouchPoints > 0)) {
      if (!clients.has(page))
        clients.set(page, await page.context().newCDPSession(page));
      const client = clients.get(page);
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [start],
      });
      for (let i = 1; i <= 5; i++) {
        await sleep(20);
        await client.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: start.x + ((end.x - start.x) * i) / 5, y: end.y }],
        });
      }
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } else {
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(end.x, end.y, { steps: 5 });
      await page.mouse.up();
    }
  }
  assert.ok(
    Math.abs(Number(await attr(page, 'x')) - x) <= 3.2,
    'The crane should reach the selected station.',
  );
}
async function geometry(page, object) {
  const field = await scene(page).boundingBox();
  const center = await object.evaluate((el) => {
    const picture = el.querySelector('[data-chime-paint]');
    if (picture) {
      // The SVG bounds include the whole atlas. Only the viewBox is painted.
      const crop = picture.viewBox.baseVal;
      const point = picture.createSVGPoint();
      point.x = crop.x + crop.width / 2;
      point.y = crop.y + crop.height / 2;
      const projected = point.matrixTransform(picture.getScreenCTM());
      return { x: projected.x, y: projected.y };
    }
    const box = el.getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  });
  assert.ok(field?.width && field.height);
  return {
    x: ((center.x - field.x) * 100) / field.width,
    y: ((center.y - field.y) * 100) / field.height,
  };
}
async function at(page, name, location) {
  const object = piece(page, name);
  assert.equal(await object.getAttribute('data-chime-location'), location);
  return geometry(page, object);
}
async function operate(page, press, nextPhase, result) {
  await press(action(page, 'magnet'));
  await page
    .locator(
      `${root}[data-chime-phase="${nextPhase}"][data-chime-result="${result}"]`,
    )
    .waitFor();
}
async function lift(page, press, name) {
  const deck = await at(page, name, 'deck');
  await operate(page, press, 'carry', 'caught');
  const raised = await at(page, name, 'load');
  assert.equal(await attr(page, 'load'), name);
  assert.ok(
    raised.y < deck.y - 15,
    'The piece should visibly rise off the deck.',
  );
}
async function carry(page, press, name, x) {
  const before = await at(page, name, 'load');
  const magnetBefore = await geometry(
    page,
    scene(page).locator('[data-chime-magnet]'),
  );
  await aim(page, press, x);
  const moved = await at(page, name, 'load');
  const magnetMoved = await geometry(
    page,
    scene(page).locator('[data-chime-magnet]'),
  );
  assert.ok(
    Math.abs(moved.x - before.x) > 7,
    'The suspended piece should move along the rail.',
  );
  assert.ok(
    Math.abs(moved.x - before.x - (magnetMoved.x - magnetBefore.x)) < 2,
    'The load should travel with the magnet.',
  );
}
async function hang(page, press, name, hook, x, count) {
  await carry(page, press, name, x);
  assert.equal(
    await action(page, 'magnet').getAttribute('data-chime-cue'),
    'true',
  );
  assert.equal(await page.locator('[data-chime-hook-hint]:visible').count(), 0);
  await operate(page, press, count === 3 ? 'ready' : 'aim', 'hung');
  const hanging = await at(page, name, 'rack');
  const peg = await geometry(page, page.locator(`[data-chime-hook="${hook}"]`));
  assert.ok(Math.abs(hanging.x - peg.x) < 3);
  assert.equal(Number(await attr(page, 'count')), count);
}
export const chimes = {
  root,
  home: '[data-chime-action="home"]',
  replay: '[data-chime-action="replay"]',
  keyboardPress,
  async start(page) {
    await waitPhase(page, 'aim');
    await page.locator('[data-chime-art]').evaluate((img) => img.decode());
    assert.equal(Number(await attr(page, 'count')), 0);
    assert.equal(Number(await attr(page, 'x')), 24);
    for (const [name, x] of [
      ['triangle', 24],
      ['float', 36],
      ['bell', 48],
      ['tube', 60],
    ]) {
      assert.ok(
        Math.abs((await at(page, name, 'deck')).x - x) < 3,
        'Expected ' + name + ' at its pictured deck station.',
      );
    }
  },
  async wrong(page, press) {
    const wood = await at(page, 'float', 'deck');
    await aim(page, press, 36);
    await operate(page, press, 'aim', 'float');
    assert.equal(await attr(page, 'load'), '');
    assert.equal(Number(await attr(page, 'count')), 0);
    const after = await at(page, 'float', 'deck');
    assert.ok(Math.abs(after.y - wood.y) < 1);
  },
  async first(page, press) {
    await aim(page, press, 24);
    await lift(page, press, 'triangle');
    await page
      .locator(
        '[data-chime-hook="0"] [data-chime-hook-hint][data-chime-cue="true"]',
      )
      .waitFor();
    // Drop onto the bell, then lift the triangle again from the top of the stack.
    await carry(page, press, 'triangle', 48);
    await operate(page, press, 'aim', 'dropped');
    const dropped = await at(page, 'triangle', 'deck'),
      bell = await at(page, 'bell', 'deck');
    assert.ok(Math.abs(dropped.x - bell.x) < 3 && dropped.y < bell.y - 3);
    assert.equal(Number(await attr(page, 'count')), 0);
    await lift(page, press, 'triangle');
    await hang(page, press, 'triangle', 2, 92, 1);
  },
  async finish(page, press) {
    const hung = await at(page, 'triangle', 'rack');
    await aim(page, press, 48);
    await lift(page, press, 'bell');
    await carry(page, press, 'bell', 92);
    await page
      .locator(
        '[data-chime-hook="1"] [data-chime-hook-hint][data-chime-cue="true"]',
      )
      .waitFor();
    await operate(page, press, 'aim', 'occupied');
    const fallen = await at(page, 'bell', 'deck'),
      original = await at(page, 'triangle', 'rack');
    assert.ok(Math.abs(fallen.x - hung.x) < 4 && fallen.y > hung.y + 5);
    assert.ok(Math.abs(original.x - hung.x) < 1);
    assert.equal(Number(await attr(page, 'count')), 1);
    await lift(page, press, 'bell');
    await hang(page, press, 'bell', 0, 70, 2);
    await aim(page, press, 60);
    await lift(page, press, 'tube');
    await hang(page, press, 'tube', 1, 81, 3);
    assert.equal(
      await page.locator('[data-chime-location="rack"]:visible').count(),
      3,
    );
    await at(page, 'float', 'deck');
    const art = page.locator('[data-chime-art]');
    const harbour = await art.getAttribute('src');
    await press(action(page, 'breeze'));
    await waitPhase(page, 'sunrise');
    const sunriseRack = await page
      .locator('[data-chime-location="rack"]')
      .evaluateAll((items) =>
        items
          .map((item) => {
            const picture = item.querySelector('[data-chime-paint]');
            return {
              name: item.dataset.chimePiece,
              x: item.querySelector('[data-chime-eye]').getBoundingClientRect()
                .x,
              crop: picture.viewBox.baseVal.width,
              atlas: picture.querySelector('image').width.baseVal.value,
            };
          })
          .sort((a, b) => a.x - b.x),
      );
    assert.deepEqual(
      sunriseRack.map((piece) => piece.name),
      ['bell', 'tube', 'triangle'],
    );
    assert.ok(
      sunriseRack.every((piece) => piece.crop > 0 && piece.crop < piece.atlas),
      'The ending should display the three hung pieces in their chosen order.',
    );
    await art.evaluate((img) => img.decode());
    assert.ok(
      harbour !== (await art.getAttribute('src')),
      'The breeze should reveal the sunrise scene.',
    );
    await action(page, 'replay').waitFor();
  },
};
