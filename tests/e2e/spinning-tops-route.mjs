import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-spinning-tops]',
  scene = '[data-top-scene]',
  action = (id) => 'button[data-top-action="' + id + '"]';
const retained = new WeakMap();
const near = (a, b, tol = 0.08) =>
  assert.ok(Math.abs(a - b) < tol, 'expected ' + a + ' near ' + b);
const reduced = (page) =>
  page.evaluate(
    () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
  );
async function drag(page, points, inspect) {
  const svg = page.locator(scene);
  await svg.scrollIntoViewIfNeeded();
  const screen = await svg.evaluate(
    (el, p) =>
      p.map(([x, y]) => {
        const at = new window.DOMPoint(x, y).matrixTransform(el.getScreenCTM());
        return { x: at.x, y: at.y };
      }),
    points,
  );
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0),
    session = touch ? await page.context().newCDPSession(page) : null;
  const dispatch = (type, p) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: p ? [{ ...p, radiusX: 2, radiusY: 2 }] : [],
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
      if (i === screen.length - 1) {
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
async function inspect(page, bed) {
  return page.locator('[data-top-display="' + bed + '"]').evaluate((el) => {
    const which = (selector) => el.querySelector(selector);
    const local = (selector) => {
      const node = which(selector);
      if (!node) return null;
      const m = el.getScreenCTM().inverse().multiply(node.getScreenCTM());
      return { x: m.e, y: m.f };
    };
    const trace = which('[data-top-trail]');
    return {
      tip: local('[data-top-tip]'),
      bead: local('[data-top-bead]'),
      end: local('[data-top-cord-end]'),
      wraps: [...el.querySelectorAll('[data-top-wrap]')].map((e) =>
        Number(e.getAttribute('stroke-dashoffset')),
      ),
      ballast: Number(el.getAttribute('data-top-ballast')),
      pull: Number(el.getAttribute('data-top-pull')),
      frame: Number(which('[data-top-tip]').getAttribute('data-top-frame')),
      shaft: which('[data-top-shaft]').getAttribute('transform'),
      rotation: which('[data-top-rotation]').getAttribute('transform'),
      trail: trace?.getAttribute('d'),
      lit: el.querySelectorAll('[data-top-lit=true]').length,
    };
  });
}
async function rest(page, press) {
  if (await reduced(page)) {
    for (let i = 0; i < 6; i++) await press(page.locator(action('step')));
  }
  await page.locator(root + '[data-top-phase="rest"]').waitFor();
}
const segment = (a, b) =>
  Array.from({ length: 5 }, (_, i) => [
    a.x + ((b.x - a.x) * i) / 4,
    a.y + ((b.y - a.y) * i) / 4,
  ]);
async function roll(page, press, bed) {
  let state = await inspect(page, bed);
  if (press === keyboardPress) {
    await press(page.locator(action(bed === 'daisy' ? 'inner' : 'outer')));
    for (let i = 0; i < 3; i++) await press(page.locator(action('more')));
    await press(page.locator(action('launch')));
  } else {
    const move = { x: state.tip.x - 19, y: state.tip.y - 20 },
      shift = { x: move.x + 7, y: move.y - 4 };
    await drag(page, segment(move, shift), async () => {
      const held = await inspect(page, bed);
      near(held.tip.x, state.tip.x + 7, 2.1);
    });
    state = await inspect(page, bed);
    const target = bed === 'daisy' ? 0.25 : 0.86,
      shiftBead = {
        x: state.bead.x + (target - state.ballast) * 40,
        y: state.bead.y,
      };
    await drag(page, segment(state.bead, shiftBead), async () => {
      const held = await inspect(page, bed);
      near(held.ballast, target, 0.065);
      near(held.bead.x, held.tip.x + 3 + 40 * held.ballast, 0.02);
    });
    state = await inspect(page, bed);
    const handle = {
      x: state.end.x + (0.89 - state.pull) * 90,
      y: state.end.y,
    };
    await drag(page, segment(state.end, handle), async () => {
      const held = await inspect(page, bed);
      near(held.pull, 0.89, 0.035);
      near(held.end.x, held.tip.x + 58 + 90 * held.pull, 0.02);
      assert.ok(held.wraps[2] > state.wraps[2]);
    });
  }
  if (await reduced(page)) {
    const zero = await inspect(page, bed);
    assert.equal(zero.frame, 0);
    await press(page.locator(action('step')));
    const moved = await inspect(page, bed);
    assert.equal(moved.frame, 12);
    assert.notEqual(moved.rotation, zero.rotation);
    assert.ok(
      Math.hypot(moved.tip.x - zero.tip.x, moved.tip.y - zero.tip.y) > 0.2,
    );
    for (let i = 0; i < 5; i++) await press(page.locator(action('step')));
  } else {
    await page.waitForFunction(
      () =>
        Number(
          document
            .querySelector('[data-top-tip]')
            .getAttribute('data-top-frame'),
        ) >= 10,
    );
    const f = await inspect(page, bed);
    assert.ok(f.trail.length > 80);
    assert.ok(f.frame < 72);
    await page.locator(root + '[data-top-phase="rest"]').waitFor();
  }
  const end = await inspect(page, bed);
  assert.equal(end.frame, 72);
  assert.equal(end.trail.split('L').length, 73);
  assert.ok(end.rotation !== null && end.shaft !== null);
  assert.equal(end.lit, bed === 'daisy' ? 0 : 2);
  retained.get(page)[bed] = end;
  await press(page.locator(action('keep')));
}
export const tops = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page
      .locator(root + '[data-top-order=""][data-top-phase="work"]')
      .waitFor();
    assert.equal(await page.locator('[data-top-cue]').count(), 1);
    retained.set(page, {});
  },
  async wrong(page, press) {
    await press(page.locator(action('launch')));
    await rest(page, press);
    assert.equal(
      await page.locator(root).getAttribute('data-top-result'),
      'short',
    );
    assert.equal(await page.locator(action('keep')).count(), 0);
    await press(page.locator(action('rewrap')));
    for (let i = 0; i < 2; i++) await press(page.locator(action('outer')));
    for (let i = 0; i < 3; i++) await press(page.locator(action('more')));
    await press(page.locator(action('launch')));
    await rest(page, press);
    assert.equal(
      await page.locator(root).getAttribute('data-top-result'),
      'out',
    );
    assert.equal(await page.locator(root).getAttribute('data-top-order'), '');
    await press(page.locator(action('rewrap')));
    const reset = await inspect(page, 'daisy');
    near(reset.pull, 0.1);
    near(reset.ballast, 1);
    for (let i = 0; i < 2; i++) await press(page.locator(action('inner')));
  },
  async first(page, press) {
    const touch = await page.evaluate(() => navigator.maxTouchPoints > 0),
      locale = await page
        .locator(root)
        .evaluate((n) => n.closest('[lang]').lang);
    const bed =
      press === keyboardPress || (touch && locale === 'el-GR')
        ? 'lantern'
        : 'daisy';
    await press(page.locator('button[data-top-bed="' + bed + '"]'));
    await roll(page, press, bed);
    assert.equal(await page.locator(root).getAttribute('data-top-order'), bed);
  },
  async finish(page, press) {
    const first = await page.locator(root).getAttribute('data-top-order'),
      second = first === 'daisy' ? 'lantern' : 'daisy';
    await roll(page, press, second);
    const stage = await page.locator('[data-top-art]').getAttribute('src');
    await press(page.locator(action('show')));
    await page.locator(root + '[data-top-phase="fair"]').waitFor();
    assert.ok(
      stage !== (await page.locator('[data-top-art]').getAttribute('src')),
    );
    assert.equal(
      await page.locator(root).getAttribute('data-top-order'),
      [first, second].join(','),
    );
    for (const bed of [first, second]) {
      const final = await inspect(page, bed),
        original = retained.get(page)[bed];
      near(final.tip.x, original.tip.x);
      near(final.tip.y, original.tip.y);
      near(final.bead.x, original.bead.x);
      near(final.bead.y, original.bead.y);
      assert.equal(final.rotation, original.rotation);
      assert.equal(final.shaft, original.shaft);
      assert.equal(final.trail, original.trail);
      const encore = page.locator('button[data-top-encore="' + bed + '"]');
      await press(encore);
      if (await reduced(page)) {
        await press(encore);
      } else {
        await page.waitForFunction(
          (id) =>
            Number(
              document
                .querySelector('[data-top-display="' + id + '"] [data-top-tip]')
                .getAttribute('data-top-frame'),
            ) >= 8,
          bed,
        );
      }
      const again = await inspect(page, bed);
      assert.ok(again.frame > 0 && again.frame < 72);
      assert.ok(original.trail.startsWith(again.trail));
      assert.notEqual(again.rotation, original.rotation);
    }
  },
};
