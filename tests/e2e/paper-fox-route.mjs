import { tabBudget } from './story-keyboard.mjs';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
const root = '[data-paper-fox]';
const tips = {
  left: [143, 157],
  right: [539, 157],
  nose: [341, 330],
};
const action = (page, name) => page.locator(`[data-fox-action="${name}"]`);
const corner = (page, name) => page.locator(`[data-fox-corner="${name}"]`);
const waitPhase = (page, name) =>
  page.locator(`${root}[data-fox-phase="${name}"]`).waitFor();
const attr = (page, name) =>
  page.locator(root).getAttribute('data-fox-' + name);
const touch = (page) =>
  page.evaluate(() => globalThis.navigator.maxTouchPoints > 0);
const distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const clients = new WeakMap();
async function keyboardPress(button) {
  const limit = await tabBudget(button.page());
  for (let i = 0; i < limit; i++) {
    if (await button.evaluate((el) => el === el.ownerDocument.activeElement)) {
      await button.page().keyboard.press('Space');
      return;
    }
    await button.page().keyboard.press('Tab', { delay: 25 });
  }
  assert.fail('Tab could not reach ' + button);
}
async function crop(page, id) {
  const polygon = page.locator(`[data-fox-flap="${id}"]`);
  return polygon.evaluate((el) => ({
    points: Array.from(el.points, (p) => [p.x, p.y]),
    angle: Number(el.dataset.foxAngle),
    face: el.dataset.foxFace,
  }));
}
// Reflect the source tip in the actual on-screen hinge, independently of the fold model.
function reflectedTip(tip, a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const t = ((tip[0] - a[0]) * dx + (tip[1] - a[1]) * dy) / (dx * dx + dy * dy);
  return [2 * (a[0] + t * dx) - tip[0], 2 * (a[1] + t * dy) - tip[1]];
}
async function pointer(page, tip, goal, drag) {
  const scene = page.locator('[data-fox-scene]');
  await scene.scrollIntoViewIfNeeded();
  const coords = await page.locator('[data-fox-track]').evaluate(
    (svg, { tip, goal }) => {
      return [tip, goal].map(([x, y]) => {
        const p = svg.createSVGPoint();
        p.x = x;
        p.y = y;
        const location = p.matrixTransform(svg.getScreenCTM());
        return { x: location.x, y: location.y };
      });
    },
    { tip, goal },
  );
  const [from, to] = coords;
  if (!(await touch(page))) {
    if (!drag) {
      await page.mouse.click(to.x, to.y);
      return;
    }
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 10 });
    await page.mouse.up();
    return;
  }
  if (!clients.has(page))
    clients.set(page, await page.context().newCDPSession(page));
  const client = clients.get(page);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [drag ? from : to],
  });
  if (drag) {
    for (let i = 1; i <= 8; i++) {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [
          {
            x: from.x + ((to.x - from.x) * i) / 8,
            y: from.y + ((to.y - from.y) * i) / 8,
          },
        ],
      });
      await sleep(20);
    }
  }
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
}
async function sampleFlap(page, id) {
  return page.locator(root).evaluate(async (el, id) => {
    const samples = [],
      start = globalThis.performance.now();
    while (globalThis.performance.now() - start < 7000) {
      await new Promise((resolve) => globalThis.requestAnimationFrame(resolve));
      const flap = el.querySelector('[data-fox-flap="' + id + '"]');
      if (!flap) continue;
      const points = Array.from(flap.points, (p) => [p.x, p.y]);
      const angle = Number(flap.dataset.foxAngle);
      if (
        angle > 0 &&
        (!samples.length || Math.abs(samples.at(-1).angle - angle) > 0.1)
      ) {
        samples.push({ angle, points, face: flap.dataset.foxFace });
      }
      if (samples.length && angle > 179 && el.dataset.foxPhase !== 'folding')
        return samples;
    }
    throw new Error('The paper corner did not complete its fold.');
  }, id);
}
export async function foldFox(page, press, id, direction, drag = false) {
  if ((await attr(page, 'selected')) !== id) await press(corner(page, id));
  await waitPhase(page, 'selected');
  const crease = await page
    .locator(`[data-fox-crease="${direction}"]`)
    .evaluate((line) => [
      [line.x1.baseVal.value, line.y1.baseVal.value],
      [line.x2.baseVal.value, line.y2.baseVal.value],
    ]);
  const tip = tips[id];
  const target = await page
    .locator(`[data-fox-destination="${direction}"]`)
    .evaluate((ghost) => {
      const matrix = ghost.transform.baseVal.consolidate().matrix;
      return [matrix.e, matrix.f];
    });
  const observe = sampleFlap(page, id);
  const perform =
    press === keyboardPress
      ? press(action(page, direction))
      : pointer(page, tip, target, drag);
  const [samples] = await Promise.all([observe, perform]);
  const after = await crop(page, id);
  assert.equal(after.face, 'back');
  assert.ok(after.angle > 179);
  const [a, b, end] = after.points;
  assert.ok(
    distance(a, crease[0]) < 1 && distance(b, crease[1]) < 1,
    'The folded triangle should be hinged on the visible crease line.',
  );
  assert.ok(
    distance(reflectedTip(tip, a, b), end) < 1,
    'The actual paper tip must reflect across its hinge.',
  );
  assert.ok(distance(end, target) < 1);
  for (const sample of samples) {
    // At 90° the flap is edge-on and the tip projects onto its hinge.
    const t = (1 - Math.cos((sample.angle * Math.PI) / 180)) / 2;
    const reference = [
      tip[0] + t * (end[0] - tip[0]),
      tip[1] + t * (end[1] - tip[1]),
    ];
    assert.ok(
      distance(sample.points[0], a) < 1 && distance(sample.points[1], b) < 1,
      'The two hinge endpoints must stay still.',
    );
    assert.ok(
      distance(sample.points[2], reference) < 1.6,
      'The projected tip must follow the rotating sheet.',
    );
  }
  return { samples, after };
}
async function undo(page, press, id) {
  await press(action(page, 'undo'));
  await waitPhase(page, 'selected');
  const reset = await crop(page, id);
  assert.ok(distance(reset.points[2], tips[id]) < 1);
  assert.equal(reset.face, 'front');
  assert.equal(reset.angle, 0);
}
async function choices(page, press) {
  const reversed = press === keyboardPress || (await touch(page));
  return reversed
    ? { first: 'right', second: 'left', pattern: 'leaves' }
    : { first: 'left', second: 'right', pattern: 'dots' };
}
async function ink(page, press, pattern) {
  if ((await attr(page, 'pattern')) !== pattern)
    await press(page.locator(`[data-fox-paper="${pattern}"]`));
  assert.equal(await attr(page, 'pattern'), pattern);
  await printGeometry(page, pattern);
}
async function printGeometry(page, pattern) {
  const print = page.locator(`[data-fox-face-print="${pattern}"]`);
  const shapes = await print.evaluate((p) => {
    const ref = p.getAttribute('fill').match(/^url\(#(.+)\)$/);
    const swatch = ref && p.ownerDocument.getElementById(ref[1]);
    return {
      outline: p.getAttribute('d'),
      shapes: [...(swatch?.querySelectorAll('circle,path') ?? [])].map(
        (shape) => ({
          tag: shape.tagName,
          path: shape.getAttribute('d'),
          x: shape.getAttribute('cx'),
          y: shape.getAttribute('cy'),
          radius: shape.getAttribute('r'),
          fill: p.ownerDocument.defaultView.getComputedStyle(shape).fill,
        }),
      ),
    };
  });
  assert.equal(shapes.shapes.length, 2);
  assert.ok(
    shapes.shapes.every(
      (shape) => shape.tag === (pattern === 'dots' ? 'circle' : 'path'),
    ),
  );
  return shapes;
}
export const fox = {
  root,
  home: '[data-fox-action="home"]',
  replay: '[data-fox-action="replay"]',
  keyboardPress,
  async start(page) {
    await waitPhase(page, 'choose');
    await page.locator('[data-fox-art]').evaluate((img) => img.decode());
    assert.equal(Number(await attr(page, 'ears')), 0);
    await corner(page, 'left').waitFor();
    await corner(page, 'right').waitFor();
  },
  async wrong(page, press) {
    const { first, pattern } = await choices(page, press);
    await ink(page, press, pattern);
    await foldFox(page, press, first, 'in', true);
    await waitPhase(page, 'wrong');
    assert.equal(Number(await attr(page, 'ears')), 0);
    await undo(page, press, first);
  },
  async first(page, press) {
    const { first, pattern } = await choices(page, press);
    await ink(page, press, pattern);
    await foldFox(page, press, first, 'out', false);
    await waitPhase(page, 'choose');
    assert.equal(Number(await attr(page, 'ears')), 1);
  },
  async finish(page, press) {
    const { first, second, pattern } = await choices(page, press);
    const savedEar = await crop(page, first);
    await foldFox(page, press, second, 'in', false);
    await waitPhase(page, 'wrong');
    assert.equal(Number(await attr(page, 'ears')), 1);
    await undo(page, press, second);
    assert.deepEqual(await crop(page, first), savedEar);
    await foldFox(page, press, second, 'out', true);
    await waitPhase(page, 'choose');
    assert.equal(Number(await attr(page, 'ears')), 2);
    await foldFox(page, press, 'nose', 'out', false);
    await waitPhase(page, 'ready');
    const finished = await Promise.all(
      ['left', 'right', 'nose'].map((id) => crop(page, id)),
    );
    const originalPrint = await printGeometry(page, pattern);
    const art = page.locator('[data-fox-art]');
    const initial = await art.getAttribute('src');
    await press(action(page, 'raise'));
    await waitPhase(page, 'parade');
    await art.evaluate((img) => img.decode());
    assert.ok((await art.getAttribute('src')) !== initial);
    assert.equal(await attr(page, 'pattern'), pattern);
    assert.deepEqual(await printGeometry(page, pattern), originalPrint);
    await page.locator('[data-fox-mask]').waitFor();
    assert.deepEqual(
      await Promise.all(['left', 'right', 'nose'].map((id) => crop(page, id))),
      finished,
    );
    await action(page, 'replay').waitFor();
  },
};
