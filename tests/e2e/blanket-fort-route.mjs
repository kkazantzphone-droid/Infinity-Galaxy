import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-fort]';
const action = (id) => '[data-fort-action="' + id + '"]';
const firstDens = new WeakMap();
export async function dragFort(page, from, to, { held, cancel = false } = {}) {
  const field = page.locator('[data-fort-scene]');
  await field.scrollIntoViewIfNeeded();
  const points = await field.evaluate(
    (svg, coordinates) =>
      coordinates.map(([x, y]) => {
        const xy = new window.DOMPoint(x, y).matrixTransform(
          svg.getScreenCTM(),
        );
        return { x: xy.x, y: xy.y };
      }),
    [from, to],
  );
  const [a, b] = points;
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const c = touch ? await page.context().newCDPSession(page) : null;
  const finger = (type, q) =>
    c.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [q] : [] });
  try {
    if (c) await finger('touchStart', a);
    else {
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
    }
    for (let i = 1; i <= 8; i++) {
      const q = {
        x: a.x + ((b.x - a.x) * i) / 8,
        y: a.y + ((b.y - a.y) * i) / 8,
      };
      if (c) await finger('touchMove', q);
      else await page.mouse.move(q.x, q.y);
    }
    if (held) {
      await page.evaluate(
        () =>
          new Promise((r) =>
            window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
          ),
      );
      await held();
    }
    if (c) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await page.mouse.up();
  } finally {
    if (c) await c.detach();
  }
}
async function readDen(page) {
  return page.locator(root).evaluate((b) => {
    const d = b.dataset,
      hem = b.querySelector('[data-fort-hem]');
    return {
      room: +d.fortRoom,
      phase: d.fortPhase,
      note: d.fortNote,
      left: +d.fortLeft,
      right: +d.fortRight,
      sag: +d.fortSag,
      guest: +d.fortGuestX,
      seat: +d.fortBedX,
      door: d.fortDoor,
      path: hem.getAttribute('d'),
      length: hem.getTotalLength(),
    };
  });
}
async function furnish(page, press, room, observe) {
  const use = (id) => press(page.locator(action(id)));
  const before = await readDen(page),
    harbour = await atStoryHarbour(page);
  assert.equal(before.room, room);
  const side = (room === 0) === harbour ? 'left' : 'right';
  if (press === keyboardPress) {
    await use(side + '-chair');
    for (let i = 0; i < 7; i++)
      await page.keyboard.press(side === 'left' ? 'ArrowLeft' : 'ArrowRight');
  } else {
    const target = side === 'left' ? (room ? 62 : 68) : room ? 535 : 527;
    const y = room
      ? side === 'left'
        ? 151
        : 127
      : side === 'left'
        ? 131
        : 153;
    const offset = side === 'left' ? -6 : 6;
    await dragFort(
      page,
      [before[side] + offset, y + 13],
      [target + offset, y + 13],
      {
        held: async () => {
          assert.ok(Math.abs((await readDen(page))[side] - target) < 1.6);
        },
      },
    );
  }
  const raised = await readDen(page);
  assert.ok(raised.sag + 30 < before.sag);
  assert.ok(Math.abs(raised.length - (room ? 347 : 339)) < 0.08);
  if (!harbour) await use('door');
  await use('cushion');
  await use('invite');
  const s = await readDen(page);
  assert.equal(s.phase, 'cosy');
  assert.ok(Math.abs(s.guest - s.seat) < 0.004);
  const image = await page
    .locator('[data-fort-guest] image')
    .getAttribute('href');
  await observe?.('settled-guest-' + room);
  await use('keep');
  return { ...s, image };
}

export const fort = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(page) {
    await page
      .locator('[data-fort][data-fort-room="0"][data-fort-phase=room]')
      .waitFor();
    const s = await readDen(page);
    assert.equal(s.left, 198);
    assert.equal(s.right, 374);
  },
  async wrong(page, press, observe) {
    const initial = await readDen(page);
    if (
      press !== keyboardPress &&
      (await page.evaluate(() => navigator.maxTouchPoints > 0))
    ) {
      await dragFort(page, [initial.left - 5, 142], [initial.left - 64, 142], {
        held: async () => {
          assert.ok((await readDen(page)).sag < initial.sag - 5);
        },
        cancel: true,
      });
      assert.deepEqual(await readDen(page), initial);
    }
    await press(page.locator(action('invite')));
    const blocked = await readDen(page);
    assert.equal(blocked.note, 'brush');
    assert.equal(blocked.phase, 'room');
    assert.ok(blocked.guest < blocked.seat - 5);
    await observe?.('bear-meets-the-hem');
  },
  async first(page, press, observe) {
    firstDens.set(page, await furnish(page, press, 0, observe));
    assert.equal((await readDen(page)).room, 1);
  },
  async finish(page, press, observe) {
    const dens = [firstDens.get(page), await furnish(page, press, 1, observe)];
    await page.locator('[data-fort][data-fort-phase=party]').waitFor();
    for (const [i, s] of dens.entries()) {
      await press(page.locator(action(i ? 'second' : 'first')));
      assert.equal(
        await page.locator(root).getAttribute('data-fort-lit'),
        String(i),
      );
      const kept = page.locator('[data-fort-kept="' + i + '"]');
      const cushionX = await kept
        .locator('[data-fort-cushion]')
        .evaluate((g) => g.transform.baseVal.consolidate().matrix.e);
      assert.ok(Math.abs(cushionX - s.seat) < 0.004);
      assert.equal(
        await kept.locator('[data-fort-hem]').getAttribute('d'),
        s.path,
      );
      assert.equal(
        await kept.locator('[data-fort-guest] image').getAttribute('href'),
        s.image,
      );
      assert.ok(
        Math.abs(
          +(await kept
            .locator('[data-fort-guest]')
            .getAttribute('data-fort-x')) - s.seat,
        ) < 0.004,
      );
    }
    const zoom = page.locator(action('zoom'));
    await press(zoom);
    assert.equal(await zoom.getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('[data-fort-kept]').count(), 1);
    await press(page.locator(action('first')));
    const bear = page.locator('[data-fort-kept="0"]');
    assert.equal(
      await bear.locator('[data-fort-hem]').getAttribute('d'),
      dens[0].path,
    );
    await observe?.('close-look-at-bear');
    await press(zoom);
    assert.equal(await zoom.getAttribute('aria-pressed'), 'false');
    assert.equal(await page.locator('[data-fort-kept]').count(), 2);
    await observe?.('both-lit-blanket-forts');
  },
};
