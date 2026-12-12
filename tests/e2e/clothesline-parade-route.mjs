import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-peg-root]';
const action = (name) => '[data-peg-action="' + name + '"]';
const memo = new WeakMap();
const use = (page, press, name) => press(page.locator(action(name)));

async function cloth(scope) {
  return scope.locator('[data-peg-cloth]').evaluate((node) => ({
    ink: node.dataset.ink,
    angle: Number(node.dataset.angle),
    x: Number(node.dataset.cx),
    y: Number(node.dataset.cy),
  }));
}
async function pins(scope) {
  return scope.locator('[data-peg-tool]').evaluateAll((tools) =>
    tools.map((node) => ({
      x: Number(node.dataset.x),
      y: Number(node.dataset.y),
      angle: Number(node.dataset.angle),
      state: node.dataset.state,
    })),
  );
}
async function picturedPeg(page, i, x) {
  const field = page.locator(root + ' [data-peg-field]');
  await field.scrollIntoViewIfNeeded();
  const grip = (part) =>
    '[data-peg-grip="' + part + '"][data-index="' + i + '"]';
  const project = async (part, to) =>
    field.evaluate(
      (el, args) => {
        const node = el.querySelector(args.selector);
        const from = [Number(node.dataset.x), Number(node.dataset.y)];
        const points = [from];
        if (args.to)
          points.push(
            [(from[0] + args.to[0]) / 2, (from[1] + args.to[1]) / 2],
            args.to,
          );
        return points.map(([x, y]) => {
          const p = new window.DOMPoint(x + 3, y - 2).matrixTransform(
            el.getScreenCTM(),
          );
          return { x: p.x, y: p.y };
        });
      },
      { selector: grip(part), to },
    );
  const touch = await page.evaluate(() => window.navigator.maxTouchPoints > 0);
  const session = touch ? await page.context().newCDPSession(page) : null;
  async function gesture(points) {
    if (session) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [points[0]],
      });
      for (const point of points.slice(1))
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [point],
        });
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } else {
      await page.mouse.move(points[0].x, points[0].y);
      await page.mouse.down();
      for (const point of points.slice(1))
        await page.mouse.move(point.x, point.y);
      await page.mouse.up();
    }
  }
  try {
    await gesture(await project('tail'));
    await gesture(await project('coil', [x, 150]));
  } finally {
    if (session) await session.detach();
  }
}
async function hang(page, press, guest, alternate, pair, observe) {
  const scope = page.locator(root);
  await press(scope.locator('[data-peg-guest="' + guest + '"]'));
  if (alternate) await use(page, press, 'ink');
  for (let i = 0; i < (pair ? 2 : 1); i++) {
    await press(scope.locator('[data-peg-select="' + i + '"]'));
    if (i === 0 && press !== keyboardPress)
      await picturedPeg(page, i, alternate ? 339 : 321);
    else {
      await use(page, press, 'open');
      await use(page, press, 'hem');
      await use(page, press, 'close');
    }
    assert.equal((await pins(scope))[i].state, 'cloth');
  }
  await use(page, press, 'test');
  const fabric = await cloth(scope),
    tools = await pins(scope),
    attached = tools.filter((t) => t.state === 'cloth');
  assert.equal(attached.length, pair ? 2 : 1);
  if (pair) assert.equal(fabric.angle, 0);
  else {
    assert.ok(Math.abs(fabric.angle) > 10);
    assert.ok(Math.abs(fabric.x - attached[0].x) < 0.05);
  }
  await observe?.(
    pair ? 'two-pegs-sharing-the-hem' : 'one-peg-and-the-hanging-centre',
  );
  const original = { fabric, tools: attached };
  await use(page, press, 'keep');
  return original;
}
export const clotheslineParade = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(page) {
    await page.locator(root + '[data-phase=work]').waitFor();
    assert.deepEqual(
      (await pins(page.locator(root))).map((t) => t.state),
      ['free', 'free'],
    );
  },
  async wrong(page, press, observe) {
    const scope = page.locator(root),
      before = await cloth(scope);
    await use(page, press, 'test');
    assert.ok((await cloth(scope)).y > before.y + 30);
    await observe?.('unsupported-cloth-on-the-catch');
    await use(page, press, 'lift');
    assert.deepEqual(await cloth(scope), before);
  },
  async first(page, press, observe) {
    const alt = !(await atStoryHarbour(page)),
      guest = alt ? 'bird' : 'fox';
    memo.set(page, {
      [guest]: await hang(page, press, guest, alt, alt, observe),
    });
  },
  async finish(page, press, observe) {
    const alt = !(await atStoryHarbour(page)),
      guest = alt ? 'fox' : 'bird',
      data = memo.get(page) ?? {};
    data[guest] = await hang(page, press, guest, !alt, !alt, observe);
    await page.locator(root + '[data-phase=fair]').waitFor();
    for (const [k, v] of Object.entries(data)) {
      const postcard = page.locator('[data-peg-kept="' + k + '"]');
      assert.deepEqual(await cloth(postcard), v.fabric);
      assert.deepEqual(await pins(postcard), v.tools);
      await press(postcard);
      await page.locator(root + '[data-phase=detail]').waitFor();
      await use(page, press, 'both');
      assert.deepEqual(await cloth(postcard), v.fabric);
    }
    await observe?.('two-personal-garments-on-the-line');
  },
};
