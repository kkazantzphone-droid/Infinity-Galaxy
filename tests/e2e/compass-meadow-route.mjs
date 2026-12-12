import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-compass-meadow]';
const scene = '[data-comp-scene]';
const action = (id) => 'button[data-comp-action="' + id + '"]';
const retained = new WeakMap();
const principal = (a) => (((a % 360) + 540) % 360) - 180;
const near = (a, b, tol = 0.08) =>
  assert.ok(Math.abs(a - b) < tol, 'expected ' + a + ' near ' + b);

async function measure(page, bed) {
  const rig = page.locator('[data-comp-display="' + bed + '"]');
  return rig.evaluate((el) => {
    const loc = (selector) => {
      const element = el.querySelector(selector);
      const m = el.getScreenCTM().inverse().multiply(element.getScreenCTM());
      return { x: m.e, y: m.f, angle: (Math.atan2(m.b, m.a) * 180) / Math.PI };
    };
    return {
      center: loc('[data-comp-magnet]'),
      red: loc('[data-comp-pole="red"]'),
      blue: loc('[data-comp-pole="blue"]'),
      beetles: ['jewel', 'lady'].map((id) => ({
        pivot: loc('[data-comp-needle="' + id + '"]'),
        flower: loc('[data-comp-flower="' + id + '"]'),
        glowing:
          el
            .querySelector('[data-comp-flower="' + id + '"]')
            .getAttribute('data-comp-bloom') === 'true',
        petal: el
          .querySelector('[data-comp-flower="' + id + '"] [data-comp-token]')
          .getAttribute('data-comp-token'),
      })),
    };
  });
}
function verifyField(rig, bed) {
  const { red, blue, center } = rig;
  near((red.x + blue.x) / 2, center.x);
  near((red.y + blue.y) / 2, center.y);
  near(Math.hypot(red.x - blue.x, red.y - blue.y), 68);
  for (const { pivot: p, flower, glowing, petal } of rig.beetles) {
    const from = ({ x, y }) => {
      const dx = p.x - x,
        dy = p.y - y,
        d = Math.hypot(dx, dy, 28);
      return { x: dx / d ** 3, y: dy / d ** 3 };
    };
    const north = from(red),
      south = from(blue);
    const predicted =
      (Math.atan2(north.y - south.y, north.x - south.x) * 180) / Math.PI;
    near(principal(p.angle - predicted), 0, 0.005);
    const bearing =
      (Math.atan2(flower.y - p.y, flower.x - p.x) * 180) / Math.PI;
    assert.equal(glowing, Math.abs(principal(bearing - p.angle)) <= 18);
    assert.equal(petal, bed);
  }
}

// Send real pointer input and sample the live response before the gesture ends.
async function drag(page, points, inspect) {
  const svg = page.locator(scene);
  await svg.scrollIntoViewIfNeeded();
  const screen = await svg.evaluate(
    (el, points) =>
      points.map((p) => {
        const v = new window.DOMPoint(p.x, p.y).matrixTransform(
          el.getScreenCTM(),
        );
        return { x: v.x, y: v.y };
      }),
    points,
  );
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const session = touch ? await page.context().newCDPSession(page) : null;
  const dispatch = (type, point) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: point ? [{ ...point, radiusX: 2, radiusY: 2 }] : [],
    });
  try {
    if (touch) await dispatch('touchStart', screen[0]);
    else {
      await page.mouse.move(screen[0].x, screen[0].y);
      await page.mouse.down();
    }
    for (let i = 1; i < screen.length; i++) {
      if (touch) await dispatch('touchMove', screen[i]);
      else await page.mouse.move(screen[i].x, screen[i].y);
      if (i === 3) {
        await svg.evaluate(
          () =>
            new Promise((resolve) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(resolve),
              ),
            ),
        );
        await inspect();
      }
    }
    if (touch) await dispatch('touchEnd', null);
    else await page.mouse.up();
  } finally {
    await session?.detach();
  }
}
async function setPose(page, press, bed) {
  const drawn = await measure(page, bed),
    start = drawn.center;
  verifyField(drawn, bed);
  if (press === keyboardPress) {
    const side = bed === 'daisy' ? 'left' : 'right';
    for (let i = 0; i < 5; i++) await press(page.locator(action(side)));
    await press(page.locator(action('up')));
    for (let i = 0; i < (bed === 'daisy' ? 3 : 5); i++)
      await press(page.locator(action('cw')));
  } else {
    const goal =
      bed === 'daisy'
        ? { x: 254, y: 285, angle: 75 }
        : { x: 446, y: 309, angle: 165 };
    const slide = Array.from({ length: 7 }, (_, i) => ({
      x: start.x + ((goal.x - start.x) * i) / 6,
      y: start.y + ((goal.y - start.y) * i) / 6,
    }));
    await drag(page, slide, async () => {
      const mid = await measure(page, bed);
      verifyField(mid, bed);
      near(mid.center.x, slide[3].x, 2);
      assert.ok(
        Math.abs(
          principal(mid.beetles[0].pivot.angle - drawn.beetles[0].pivot.angle),
        ) > 1,
      );
    });
    const pivot = (await measure(page, bed)).center;
    const turn = Array.from({ length: 7 }, (_, i) => {
      const a =
        ((start.angle + ((goal.angle - start.angle) * i) / 6) * Math.PI) / 180;
      return { x: pivot.x + 34 * Math.cos(a), y: pivot.y + 34 * Math.sin(a) };
    });
    await drag(page, turn, async () => {
      const mid = await measure(page, bed);
      verifyField(mid, bed);
      near(principal(mid.center.angle - (start.angle + goal.angle) / 2), 0, 3);
    });
  }
  const posed = await measure(page, bed);
  verifyField(posed, bed);
  assert.ok(posed.beetles.every((b) => b.glowing));
  return posed;
}
export const compass = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page
      .locator(root + '[data-comp-phase="field"][data-comp-order=""]')
      .waitFor();
    assert.equal(await page.locator('[data-comp-cue]').count(), 1);
    assert.equal(
      await page.locator(root).getAttribute('data-comp-bed'),
      'daisy',
    );
    retained.set(page, {});
  },
  async wrong(page, press) {
    await press(page.locator(action('check')));
    const result = await page.locator(root).getAttribute('data-comp-result');
    assert.ok(['miss', 'one'].includes(result));
    assert.equal(await page.locator(root).getAttribute('data-comp-order'), '');
    assert.equal(await page.locator('[data-comp-cue]').count(), 1);
    const rig = await measure(page, 'daisy');
    verifyField(rig, 'daisy');
    assert.ok(rig.beetles.some((b) => !b.glowing));
  },
  async first(page, press) {
    const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
    const locale = await page
      .locator(root)
      .evaluate((n) => n.closest('[lang]').lang);
    const bed =
      press === keyboardPress || (touch && locale === 'el-GR')
        ? 'poppy'
        : 'daisy';
    await press(page.locator('button[data-comp-bed="' + bed + '"]'));
    retained.get(page)[bed] = await setPose(page, press, bed);
    await press(page.locator(action('check')));
    await page.locator(root + '[data-comp-order="' + bed + '"]').waitFor();
    assert.ok(
      await page.locator('button[data-comp-bed="' + bed + '"]').isDisabled(),
    );
  },
  async finish(page, press) {
    const first = await page.locator(root).getAttribute('data-comp-order'),
      second = first === 'daisy' ? 'poppy' : 'daisy';
    const current = retained.get(page);
    current[second] = await setPose(page, press, second);
    await press(page.locator(action('check')));
    await page.locator(root + '[data-comp-phase="ready"]').waitFor();
    assert.ok(
      await page
        .locator(action('show'))
        .evaluate((el) => el === document.activeElement),
    );
    const art = await page.locator('[data-comp-art]').getAttribute('src');
    await press(page.locator(action('show')));
    await page.locator(root + '[data-comp-phase="garden"]').waitFor();
    assert.ok(
      (await page.locator('[data-comp-art]').getAttribute('src')) !== art,
    );
    assert.deepEqual(
      await page
        .locator('[data-comp-display]')
        .evaluateAll((nodes) =>
          nodes.map((n) => n.getAttribute('data-comp-display')),
        ),
      [first, second],
    );
    for (const bed of [first, second]) {
      const lit = await measure(page, bed),
        saved = current[bed];
      verifyField(lit, bed);
      for (const source of ['center', 'red', 'blue']) {
        near(lit[source].x, saved[source].x);
        near(lit[source].y, saved[source].y);
      }
      for (let i = 0; i < lit.beetles.length; i++) {
        near(
          principal(lit.beetles[i].pivot.angle - saved.beetles[i].pivot.angle),
          0,
        );
        assert.ok(lit.beetles[i].glowing);
      }
    }
  },
};
