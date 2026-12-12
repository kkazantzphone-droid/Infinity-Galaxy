import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-meadow-fences]';
const field = '[data-fence-field]';
const action = (name) => 'button[data-fence-action="' + name + '"]';
const peg = (p, id) => p.locator('button[data-fence-peg="' + id + '"]');
const post = (id) => [
  [66, 180, 300, 420, 536][id % 5],
  [94, 205, 320][Math.floor(id / 5)],
];
const pins = async (p) =>
  (await p.locator(root).getAttribute('data-fence-pins'))
    .split(',')
    .map(Number)
    .sort((a, b) => a - b);
const corners = (p, sheep) =>
  p
    .locator('[data-fence-boundary="' + sheep + '"]')
    .evaluate((poly) => Array.from(poly.points, (point) => [point.x, point.y]));
const sorted = (points) => points.map(([x, y]) => x + ',' + y).sort();
const plans = new WeakMap();

export async function dragRibbon(p, from, to, inspect, cancel = false) {
  const svg = p.locator(field);
  await svg.scrollIntoViewIfNeeded();
  const points = await svg.evaluate(
    (el, [a, b]) =>
      Array.from({ length: 7 }, (_, i) => {
        const v = new window.DOMPoint(
          a[0] + ((b[0] - a[0]) * i) / 6,
          a[1] + ((b[1] - a[1]) * i) / 6,
        ).matrixTransform(el.getScreenCTM());
        return { x: v.x, y: v.y };
      }),
    [from, to],
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0);
  const session = touch ? await p.context().newCDPSession(p) : null;
  const finger = (type, point) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: point ? [point] : [],
    });
  try {
    if (touch) await finger('touchStart', points[0]);
    else {
      await p.mouse.move(points[0].x, points[0].y);
      await p.mouse.down();
    }
    for (let i = 1; i < points.length; i++) {
      if (touch) await finger('touchMove', points[i]);
      else await p.mouse.move(points[i].x, points[i].y);
      if (i === 3 && inspect) {
        await p.evaluate(
          () =>
            new Promise((r) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(r),
              ),
            ),
        );
        await inspect();
      }
    }
    if (touch) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (session) await session.detach();
  }
}
async function addToSegment(p, press, sheep, end) {
  if (press === keyboardPress) await press(peg(p, end));
  else {
    const x = sheep === 'cream' ? 66 : 536;
    await dragRibbon(p, [x, 207], post(end));
  }
  assert.ok((await pins(p)).includes(end));
}
async function followPaintedCue(p, press, sheep, planned) {
  const arrow = await p.locator('[data-fence-arrowhead]').evaluate((path) => {
    const [x0, y0, x1, y1] = path
      .getAttribute('d')
      .match(/-?[\d.]+/g)
      .map(Number);
    const localTip = path.getPointAtLength(Math.hypot(x1 - x0, y1 - y0));
    const field = path.closest('[data-fence-field]');
    const tip = localTip.matrixTransform(
      field.getScreenCTM().inverse().multiply(path.getScreenCTM()),
    );
    return [tip.x, tip.y];
  });
  const intended = sheep === 'cream' ? 1 : 3;
  const [x, y] = post(intended);
  assert.ok(
    Math.hypot(arrow[0] - x, arrow[1] - y) <= 43,
    'The painted arrow must end within reach of its pictured post',
  );
  if (press === keyboardPress) await press(peg(p, intended));
  else await dragRibbon(p, [sheep === 'cream' ? 66 : 536, 207], arrow);
  assert.ok((await pins(p)).includes(intended));
  if (planned !== intended) {
    await press(p.locator(action('undo')));
    await addToSegment(p, press, sheep, planned);
  }
}
async function selectedPlan(p) {
  const code = p.locator('[data-flight-code]');
  const old =
    (await code.count()) && (await code.first().textContent()) !== 'IG1-H-0-D';
  return {
    cream: [0, old ? 2 : 1, 11, 10],
    charcoal: [old ? 2 : 3, 4, 14, 13],
  };
}
export const fences = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p
      .locator(root + '[data-fence-phase="build"][data-fence-lamb="cream"]')
      .waitFor();
    assert.deepEqual(await pins(p), [0, 10]);
    plans.set(p, await selectedPlan(p));
  },
  async wrong(p, press) {
    await press(p.locator(action('check')));
    assert.equal(
      await p.locator(root).getAttribute('data-fence-result'),
      'short',
    );
    if (
      press !== keyboardPress &&
      (await p.evaluate(() => navigator.maxTouchPoints > 0))
    ) {
      await dragRibbon(p, [66, 150], post(1), undefined, true);
      assert.deepEqual(await pins(p), [0, 10]);
      await press(peg(p, 5));
      assert.deepEqual(await pins(p), [0, 5, 10]);
      await press(p.locator(action('undo')));
    }
    await addToSegment(p, press, 'cream', 2);
    await press(p.locator(action('check')));
    assert.equal(
      await p.locator(root).getAttribute('data-fence-result'),
      'clover',
    );
    await press(p.locator(action('undo')));
    await addToSegment(p, press, 'cream', 4);
    await press(p.locator(action('check')));
    assert.equal(
      await p.locator(root).getAttribute('data-fence-result'),
      'pond',
    );
    await press(p.locator(action('undo')));
    assert.deepEqual(await pins(p), [0, 10]);
  },
  async first(p, press) {
    const { cream } = plans.get(p);
    await followPaintedCue(p, press, 'cream', cream[1]);
    await press(peg(p, 11));
    await press(p.locator(action('check')));
    await p.locator(root + '[data-fence-lamb="charcoal"]').waitFor();
    assert.deepEqual(
      sorted(await corners(p, 'cream')),
      sorted(cream.map(post)),
    );
    assert.deepEqual(await pins(p), [4, 14]);
  },
  async finish(p, press) {
    const planned = plans.get(p);
    const pasture = p.locator('.fence-meadow');
    const daylight = await pasture.getAttribute('src');
    const kept = await corners(p, 'cream');
    await press(p.locator(action('check')));
    assert.deepEqual(await corners(p, 'cream'), kept);
    await followPaintedCue(p, press, 'charcoal', planned.charcoal[0]);
    await press(peg(p, 13));
    await press(p.locator(action('check')));
    await p.locator(root + '[data-fence-phase="dusk"]').waitFor();
    assert.notEqual(await pasture.getAttribute('src'), daylight);
    for (const sheep of ['cream', 'charcoal']) {
      assert.deepEqual(
        sorted(await corners(p, sheep)),
        sorted(planned[sheep].map(post)),
      );
      assert.ok(
        await p.locator('[data-fence-grazer="' + sheep + '"]').isVisible(),
      );
      const path = await p
        .locator('[data-fence-grazer="' + sheep + '"]')
        .getAttribute('data-route');
      const stops = path
        .split(/\s+/)
        .map((point) => point.split(',').map(Number));
      assert.equal(stops.length, 3);
      assert.ok(stops.flat().every(Number.isFinite));
      assert.deepEqual(
        stops.at(-1),
        sheep === 'cream' ? [164, 235] : [440, 145],
      );
    }
  },
};
