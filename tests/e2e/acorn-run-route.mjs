import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-acorn-run]';
const action = (page, name) =>
  page.locator('[data-acorn-action="' + name + '"]');
const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const cups = { wren: [132, 122], shrew: [468, 122] };

export async function rollingBall(page) {
  return page.locator(root).evaluate((el) => ({
    x: Number(el.dataset.acornX),
    y: Number(el.dataset.acornY),
    vx: Number(el.dataset.acornVx),
    vy: Number(el.dataset.acornVy),
    kind: el.dataset.acornKind,
    event: el.dataset.acornEvent,
    goal: el.dataset.acornGoal,
    phase: el.dataset.acornPhase,
  }));
}

export async function tipTray(page, direction, whileHeld) {
  const table = page.locator('[data-acorn-table]');
  await table.scrollIntoViewIfNeeded();
  const [from, to] = await table.evaluate((svg, [dx, dy]) => {
    const m = svg.getScreenCTM();
    return [
      [310, 220],
      [310 + 55 * dx, 220 + 55 * dy],
    ].map(([x, y]) => {
      const pt = new window.DOMPoint(x, y).matrixTransform(m);
      return { x: pt.x, y: pt.y };
    });
  }, direction);
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
    const session = await page.context().newCDPSession(page);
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
        if (whileHeld) await whileHeld();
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
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    try {
      await page.mouse.move(to.x, to.y);
      if (whileHeld) await whileHeld();
    } finally {
      await page.mouse.up();
    }
  }
}

export const settled = (page) =>
  page.locator(root + '[data-acorn-animating="false"]').waitFor();
async function pulse(page, press, direction, byHand = false) {
  if (byHand && press !== keyboardPress)
    await tipTray(page, directions[direction]);
  else await press(action(page, direction));
  await settled(page);
}
async function firstRecipient(page) {
  const flight = page.locator('[data-flight-code]');
  return (await flight.count()) &&
    (await flight.first().textContent()) !== 'IG1-H-0-D'
    ? 'shrew'
    : 'wren';
}
async function deliver(page, press, friend) {
  const horizontal = friend === 'wren' ? 'left' : 'right';
  for (let i = 0; i < 4; i++) await pulse(page, press, horizontal);
  const atLane = await rollingBall(page);
  assert.ok(
    Math.abs(atLane.x - cups[friend][0]) < 16,
    'Acorn reached its clear side lane',
  );
  for (let i = 0; i < 4 && (await rollingBall(page)).phase === 'roll'; i++)
    await pulse(page, press, 'up');
  const delivered = await rollingBall(page);
  assert.equal(delivered.phase, 'delivered');
  assert.equal(delivered.goal, friend);
  assert.equal(delivered.x, cups[friend][0]);
  assert.equal(delivered.y, cups[friend][1]);
}
export const acorn = {
  root,
  home: '[data-acorn-action="home"]',
  replay: '[data-acorn-action="replay"]',
  keyboardPress,
  async start(page) {
    await page
      .locator(root + '[data-acorn-phase="roll"][data-acorn-kind="gold"]')
      .waitFor();
    const ball = await rollingBall(page);
    assert.deepEqual([ball.x, ball.y, ball.vx, ball.vy], [300, 260, 0, 0]);
  },
  async wrong(page, press) {
    await pulse(page, press, 'down', true);
    const stuck = await rollingBall(page);
    assert.equal(stuck.event, 'moss');
    assert.deepEqual([stuck.x, stuck.y, stuck.vx, stuck.vy], [300, 300, 0, 0]);
    await pulse(page, press, 'up');
    const escaped = await rollingBall(page);
    assert.ok(escaped.y < stuck.y - 20 && escaped.event !== 'moss');
  },
  async first(page, press) {
    await deliver(page, press, await firstRecipient(page));
    await press(action(page, 'next'));
    const rose = await rollingBall(page);
    assert.deepEqual(
      [rose.kind, rose.phase, rose.x, rose.y],
      ['rose', 'roll', 300, 260],
    );
  },
  async finish(page, press) {
    const first = await firstRecipient(page),
      second = first === 'wren' ? 'shrew' : 'wren';
    await deliver(page, press, second);
    await press(action(page, 'next'));
    await page.locator(root + '[data-acorn-phase="ending"]').waitFor();
    for (const [kind, friend] of [
      ['gold', first],
      ['rose', second],
    ]) {
      const track = page.locator('[data-acorn-trail="' + kind + '"]');
      const points = await track.evaluate((el) =>
        Array.from(el.points, (p) => [p.x, p.y]),
      );
      assert.ok(points.length > 10);
      assert.deepEqual(points[0], [300, 260]);
      assert.deepEqual(points.at(-1), cups[friend]);
      assert.equal(
        await page
          .locator('[data-acorn-gift="' + kind + '"]')
          .getAttribute('data-recipient'),
        friend,
      );
    }
  },
};
