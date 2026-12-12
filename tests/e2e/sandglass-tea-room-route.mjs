import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-tea-root]';
const action = (k) => '[data-tea-action="' + k + '"]';
const wait = (page) => page.locator(root + '[data-busy=false]').waitFor();
async function use(page, press, k) {
  await press(page.locator(action(k)));
  await wait(page);
}
async function snapshot(page) {
  return page.locator(root).evaluate((n) => ({
    guest: n.dataset.project,
    phase: n.dataset.phase,
    time: Number(n.dataset.time),
    events: Number(n.dataset.events),
    glasses: [...n.querySelectorAll('[data-tea-field] [data-tea-glass]')].map(
      (g) => ({
        name: g.dataset.teaGlass,
        angle: Number(g.dataset.angle),
        a: Number(g.dataset.a),
        b: Number(g.dataset.b),
        upper: Number(g.dataset.upper),
      }),
    ),
  }));
}
async function turnRim(page, id, direction) {
  const field = page.locator(root + ' [data-tea-field]');
  await field.scrollIntoViewIfNeeded();
  const points = await field.evaluate(
    (n, { id, direction }) => {
      const grip = n.querySelector('[data-tea-grip="' + id + '"]'),
        cx = id === 'small' ? 218 : 379,
        cy = 195;
      const dx = grip.cx.baseVal.value - cx,
        dy = grip.cy.baseVal.value - cy;
      return Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10) * Math.PI * direction,
          pt = new window.DOMPoint(
            cx + dx * Math.cos(a) - dy * Math.sin(a) + 4,
            cy + dx * Math.sin(a) + dy * Math.cos(a) - 3,
          ).matrixTransform(n.getScreenCTM());
        return { x: pt.x, y: pt.y };
      });
    },
    { id, direction },
  );
  const touch = await page.evaluate(() => window.navigator.maxTouchPoints > 0);
  const session = touch ? await page.context().newCDPSession(page) : null;
  try {
    if (session)
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [points[0]],
      });
    else {
      await page.mouse.move(points[0].x, points[0].y);
      await page.mouse.down();
    }
    for (const point of points.slice(1)) {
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
    await wait(page);
  } finally {
    if (session) await session.detach();
  }
}
const recipes = {
  mouse: [
    ['next', 'large', 'next'],
    ['next', 'small', 'next', 'large', 'next'],
  ],
  owl: [
    ['next', 'small', 'next', 'small', 'next'],
    ['next', 'small', 'next', 'small', 'large', 'next'],
  ],
};
async function brew(page, press, guest, alternate, observe) {
  const capacity = { small: 3, large: 5 },
    upper = { ...capacity };
  let time = 0,
    turned = false;
  if (alternate) await use(page, press, 'stamp');
  for (const k of recipes[guest][Number(alternate)]) {
    if (k === 'next') {
      const flow = Math.min(...Object.values(upper).filter((v) => v > 0));
      time += flow;
      for (const size of Object.keys(upper))
        upper[size] = Math.max(0, upper[size] - flow);
      await use(page, press, k);
    } else {
      upper[k] = capacity[k] - upper[k];
      if (!turned && press !== keyboardPress) {
        await turnRim(page, k, alternate ? -1 : 1);
        turned = true;
      } else await use(page, press, k);
    }
    const s = await snapshot(page);
    assert.equal(s.time, time);
    for (const g of s.glasses) {
      assert.equal(g.a + g.b, capacity[g.name]);
      assert.equal(g.upper, upper[g.name]);
    }
    if (time === 3 && k !== 'next')
      await observe?.('turned-with-sand-still-in-the-glass');
  }
  assert.equal(time, guest === 'mouse' ? 6 : 7);
  await use(page, press, 'serve');
}
export const sandglassTea = {
  root,
  home: action('home'),
  replay: action('new'),
  keyboardPress,
  async start(page) {
    await page.locator(root + '[data-phase=work]').waitFor();
    await wait(page);
    const s = await snapshot(page);
    assert.equal(s.time, 0);
    assert.equal(s.guest, 'mouse');
  },
  async wrong(page, press, observe) {
    const first = await snapshot(page);
    await use(page, press, 'next');
    assert.equal((await snapshot(page)).time, 3);
    await use(page, press, 'serve');
    assert.equal((await snapshot(page)).phase, 'work');
    await observe?.('too-soon-to-serve');
    await use(page, press, 'undo');
    assert.deepEqual(await snapshot(page), first);
  },
  async first(page, press, observe) {
    const alternate = !(await atStoryHarbour(page)),
      guest = alternate ? 'owl' : 'mouse';
    await press(page.locator('[data-tea-project="' + guest + '"]'));
    await wait(page);
    await brew(page, press, guest, alternate, observe);
    const s = await snapshot(page);
    assert.equal(s.guest, alternate ? 'mouse' : 'owl');
    assert.equal(s.time, 0);
  },
  async finish(page, press, observe) {
    const alternate = !(await atStoryHarbour(page));
    await brew(page, press, alternate ? 'mouse' : 'owl', alternate);
    await page.locator(root + '[data-phase=fair]').waitFor();
    for (const [guest, minutes] of [
      ['mouse', 6],
      ['owl', 7],
    ]) {
      const card = page.locator('[data-tea-kept="' + guest + '"]'),
        events = await card.getAttribute('data-events');
      assert.equal(Number(await card.getAttribute('data-time')), minutes);
      const recipe = recipes[guest][Number(alternate)];
      const marks = await card
        .locator('[data-tea-receipt] [data-tea-mark]')
        .evaluateAll((nodes) =>
          nodes.map((node) => ({
            kind: node.dataset.teaMark,
            amount: Number(node.dataset.duration ?? node.dataset.sign),
            dots: node.querySelectorAll('circle').length,
          })),
        );
      assert.deepEqual(
        marks.map((mark) => mark.kind),
        recipe.map((k) => (k === 'next' ? 'flow' : k)),
      );
      assert.equal(
        marks
          .filter((mark) => mark.kind === 'flow')
          .reduce((total, mark) => total + mark.amount, 0),
        minutes,
      );
      for (const mark of marks) {
        if (mark.kind === 'flow') assert.equal(mark.dots, mark.amount);
        else assert.ok(Math.abs(mark.amount) === 1);
      }
      assert.equal(
        await card.locator('[data-tea-liquid]').getAttribute('fill'),
        await card.getAttribute('data-ink'),
      );
      await press(card);
      await wait(page);
      await use(page, press, 'previous');
      await use(page, press, 'forward');
      await use(page, press, 'both');
      assert.equal(await card.getAttribute('data-events'), events);
    }
    await observe?.('both-original-sand-timelines');
  },
};
