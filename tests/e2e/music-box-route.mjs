import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-music-box]',
  scene = '[data-box-scene]',
  action = (id) => 'button[data-box-action="' + id + '"]',
  choice = (id) => 'button[data-box-score="' + id + '"]',
  cell = (t, s) => '[data-box-cell="' + t + '-' + s + '"]';
const nearly = (a, b, tol = 0.08) =>
  assert.ok(Math.abs(a - b) <= tol, 'expected ' + a + ' near ' + b);
const head = new WeakMap();
async function drag(page, points, inspect) {
  const svg = page.locator(scene);
  await svg.scrollIntoViewIfNeeded();
  const screen = await svg.evaluate(
    (el, p) =>
      p.map(([x, y]) => {
        const a = new window.DOMPoint(x, y).matrixTransform(el.getScreenCTM());
        return { x: a.x, y: a.y };
      }),
    points,
  );
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0),
    session = touch ? await page.context().newCDPSession(page) : null;
  const send = (type, p) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: p ? [{ ...p, radiusX: 2, radiusY: 2 }] : [],
    });
  try {
    if (touch) await send('touchStart', screen[0]);
    else {
      await page.mouse.move(screen[0].x, screen[0].y);
      await page.mouse.down();
    }
    for (const [i, p] of screen.slice(1).entries()) {
      if (touch) await send('touchMove', p);
      else await page.mouse.move(p.x, p.y);
      if (inspect) {
        await svg.evaluate(
          () =>
            new Promise((r) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(r),
              ),
            ),
        );
        await inspect(i);
      }
    }
    if (touch) await send('touchEnd', null);
    else await page.mouse.up();
  } finally {
    await session?.detach();
  }
}
async function aim(page, press, slot, track, physical) {
  if (physical && press !== keyboardPress) {
    const x = { low: 226, mid: 301, high: 376 }[track],
      theta = ((90 - (slot + 1) * 60) * Math.PI) / 180,
      y = 178 + 57 * Math.sin(theta);
    await drag(
      page,
      [
        [148, 239],
        [197, 228],
        [x, y],
      ],
      async (i) => {
        if (i === 0)
          assert.equal(await page.locator('[data-box-carried]').count(), 1);
      },
    );
  } else await press(page.locator(cell(track, slot)));
  assert.equal(
    await page.locator(cell(track, slot)).getAttribute('aria-pressed'),
    'true',
  );
}
async function testTune(page, press, who, physical) {
  const track = who === 'bird' ? 'high' : 'low',
    shift = who === 'bird' ? (physical ? 0 : 1) : physical ? 0 : 3,
    other = (shift + (who === 'bird' ? 2 : 1)) % 6;
  await aim(page, press, shift, track, physical && shift <= 1);
  await aim(page, press, other, track, false);
  await aim(page, press, shift, 'mid', false);
  await press(page.locator(action('keep')));
  assert.equal(await page.locator(root).getAttribute('data-box-result'), 'try');
  const stored = (
    await page.locator('[data-box-strip]').getAttribute('data-box-strip')
  )
    .split(',')
    .map(Number);
  for (let slot = 0; slot < 6; slot++) {
    await press(page.locator(action('forward')));
    const mask = stored[slot],
      states = await page
        .locator('[data-box-strike]')
        .getAttribute('data-box-strike', { timeout: 140 })
        .catch(() => null);
    if (!mask)
      assert.equal(await page.locator('[data-box-silence]').count(), 1);
    else {
      assert.equal(
        states,
        ['low', 'mid', 'high'].filter((_, i) => mask & (1 << i)).join(','),
      );
      for (const [i, t] of ['low', 'mid', 'high'].entries())
        if (mask & (1 << i)) {
          const y = Number(
              await page
                .locator(
                  '[data-box-peg="' + t + '-' + slot + '"] [data-box-peg-tip]',
                )
                .getAttribute('cy'),
            ),
            tip = Number(
              await page
                .locator('[data-box-tooth-tip="' + t + '"]')
                .getAttribute('cy'),
            );
          nearly(y, 244);
          nearly(tip, y);
        }
    }
  }
  assert.equal(await page.locator(root).getAttribute('data-box-seen'), '63');
  head.get(page)[who] = stored;
  await press(page.locator(action('keep')));
}
export const musicBox = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page
      .locator(root + '[data-box-phase="work"][data-box-kept=""]')
      .waitFor();
    head.set(page, {});
    assert.equal(await page.locator('[data-box-cue]').count(), 1);
    assert.equal(
      await page.locator('[data-box-strip]').getAttribute('data-box-strip'),
      '0,0,0,0,0,0',
    );
  },
  async wrong(page, press) {
    if (press !== keyboardPress) {
      await drag(page, [
        [148, 239],
        [145, 176],
        [130, 161],
      ]);
      assert.equal(
        await page.locator(root).getAttribute('data-box-result'),
        'miss',
      );
      const deg = [0, 75, 151, 179, 207, 265, 321, 360],
        points = deg.map((d) => [
          490 + 42 * Math.cos((d * Math.PI) / 180),
          178 + 42 * Math.sin((d * Math.PI) / 180),
        ]);
      await drag(page, points, async (i) => {
        const angle = Number(
          await page.locator(root).getAttribute('data-box-angle'),
        );
        nearly(angle, deg[i + 1], 2);
      });
      await drag(page, points.reverse());
      nearly(
        Number(await page.locator(root).getAttribute('data-box-angle')),
        0,
        2,
      );
    } else {
      await press(page.locator(action('back')));
      await press(page.locator(action('forward')));
    }
    await press(page.locator(cell('mid', 1)));
    await press(page.locator(cell('mid', 1)));
    assert.equal(
      await page.locator('[data-box-strip]').getAttribute('data-box-strip'),
      '0,0,0,0,0,0',
    );
    await press(page.locator(action('keep')));
    assert.equal(
      await page.locator(root).getAttribute('data-box-result'),
      'need',
    );
  },
  async first(page, press) {
    const alternate =
        press === keyboardPress ||
        (await page.evaluate(() => navigator.maxTouchPoints > 0)),
      first = alternate ? 'rabbit' : 'bird';
    await press(page.locator(choice(first)));
    await testTune(page, press, first, true);
    assert.equal(await page.locator(root).getAttribute('data-box-kept'), first);
  },
  async finish(page, press) {
    const first = await page.locator(root).getAttribute('data-box-kept'),
      second = first === 'bird' ? 'rabbit' : 'bird';
    await testTune(page, press, second, false);
    assert.equal(
      await page.locator(root).getAttribute('data-box-kept'),
      first + ',' + second,
    );
    const old = await page.locator('[data-box-art]').getAttribute('href');
    await press(page.locator(action('show')));
    await page.locator(root + '[data-box-phase="show"]').waitFor();
    assert.notEqual(
      await page.locator('[data-box-art]').getAttribute('href'),
      old,
    );
    for (const who of [first, second]) {
      await press(page.locator(choice(who)));
      const full = head.get(page)[who];
      assert.deepEqual(
        (await page.locator('[data-box-strip]').getAttribute('data-box-strip'))
          .split(',')
          .map(Number),
        full,
      );
      const dancer = page.locator('[data-box-dancer="' + who + '"]');
      const taps = [];
      let danced = false,
        rested = false;
      for (let i = 0; i < 6; i++) {
        await press(page.locator(action('forward')));
        const pose = await dancer.getAttribute('transform');
        if (!full[i]) {
          assert.equal(pose, 'translate(0 0) rotate(0)');
          rested = true;
        } else if (full[i] & (who === 'bird' ? 4 : 1)) {
          assert.notEqual(pose, 'translate(0 0) rotate(0)');
          danced = true;
          if (who === 'rabbit') taps.push(pose);
        }
      }
      assert.ok(danced && rested);
      if (who === 'rabbit')
        assert.equal(
          new Set(taps).size,
          2,
          'two consecutive taps have distinct left and right resting poses even with motion off',
        );
    }
  },
};
