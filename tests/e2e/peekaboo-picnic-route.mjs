import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-peek]';
const action = (id) => '[data-peek-action="' + id + '"]';
const guests = new WeakMap();
const phase = (p) => p.locator(root).getAttribute('data-peek-phase');

export async function dragPicnic(p, from, to, { held, cancel = false } = {}) {
  const field = p.locator('[data-peek-scene]');
  await field.scrollIntoViewIfNeeded();
  const { start, end, touch } = await field.evaluate(
    (svg, pair) => {
      const [start, end] = pair.map(([x, y]) => {
        const q = new window.DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
        return { x: q.x, y: q.y };
      });
      return { start, end, touch: navigator.maxTouchPoints > 0 };
    },
    [from, to],
  );
  const touchSession = touch ? await p.context().newCDPSession(p) : null;
  const send = (type, at) =>
    touchSession.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: at ? [at] : [],
    });
  try {
    if (touch) await send('touchStart', start);
    else {
      await p.mouse.move(start.x, start.y);
      await p.mouse.down();
    }
    for (let n = 1; n <= 8; n++) {
      const x = start.x + ((end.x - start.x) * n) / 8,
        y = start.y + ((end.y - start.y) * n) / 8;
      if (touch) await send('touchMove', { x, y });
      else await p.mouse.move(x, y);
    }
    if (held) {
      await p.evaluate(
        () =>
          new Promise((resolve) =>
            window.requestAnimationFrame(() =>
              window.requestAnimationFrame(resolve),
            ),
          ),
      );
      await held();
    }
    if (touch) await send(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (touchSession) await touchSession.detach();
  }
}
function positions(p) {
  return p.locator('[data-peek-cup]').evaluateAll((cups) =>
    cups.map((c) => ({
      slot: +c.dataset.peekCup,
      identity: +c.dataset.peekIdentity,
      point: c.dataset.peekLocation.split(',').map(Number),
    })),
  );
}
async function roundPlan(p) {
  const round = +(await p.locator(root).getAttribute('data-peek-round'));
  const fromLeft = (await atStoryHarbour(p)) === (round === 0);
  return { round, slot: fromLeft ? 0 : 2, pairs: fromLeft ? [0, 1] : [1, 0] };
}
async function exchange(p, press, pair) {
  const before = await positions(p);
  if (press === keyboardPress) {
    const control = p.locator('[data-peek-pull="' + pair + '"]');
    await press(control);
    assert.equal(
      +(await p.locator(root).getAttribute('data-peek-progress')),
      0.5,
    );
    const crossed = await positions(p);
    const front = crossed.find((c) => c.slot === pair + 1),
      back = crossed.find((c) => c.slot === pair);
    assert.equal(front.point[0], back.point[0]);
    assert.ok(front.point[1] > back.point[1] + 100);
    await press(control);
  } else {
    const x = pair ? 356 : 68;
    await dragPicnic(p, [x, 310], [x + 166, 310], {
      held: async () => {
        assert.equal(await phase(p), 'swap');
        const progress = +(await p
          .locator(root)
          .getAttribute('data-peek-progress'));
        assert.ok(
          progress > 0.98,
          'Held ribbon ' + pair + ' reached ' + progress + ' of its exchange',
        );
      },
    });
  }
  const after = await positions(p);
  for (const old of before) {
    const slot =
      old.slot === pair ? pair + 1 : old.slot === pair + 1 ? pair : old.slot;
    assert.equal(after.find((c) => c.slot === slot).identity, old.identity);
  }
}
async function wrong(p, press, observe) {
  const plan = await roundPlan(p),
    slotX = 112 + 188 * plan.slot;
  const toy = p.locator('[data-peek-toy] image'),
    picture = await toy.getAttribute('href');
  const initial = await positions(p),
    carrier = initial.find((c) => c.slot === plan.slot).identity;
  if (press === keyboardPress)
    await press(p.locator('[data-peek-slot="' + plan.slot + '"]'));
  else {
    if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
      await dragPicnic(p, [311, 297], [slotX + 11, 184], { cancel: true });
      assert.equal(await phase(p), 'hide');
      assert.equal(await toy.getAttribute('href'), picture);
    }
    await dragPicnic(p, [311, 297], [slotX + 11, 184]);
  }
  assert.equal(await phase(p), 'swap');
  assert.equal(await toy.count(), 0);
  assert.equal(
    +(await p.locator(root).getAttribute('data-peek-carrier')),
    carrier,
  );
  for (const pair of plan.pairs) await exchange(p, press, pair);
  assert.equal(await phase(p), 'guess');
  const correct = plan.slot === 0 ? 2 : 0,
    incorrect = 1;
  await press(p.locator('[data-peek-slot="' + incorrect + '"]'));
  assert.equal(await phase(p), 'guess');
  assert.equal(await p.locator('[data-peek-crumb]').count(), 1);
  assert.equal(await p.locator('[data-peek-found-toy]').count(), 0);
  const saved = guests.get(p) ?? [];
  saved[plan.round] = { correct, carrier, picture };
  guests.set(p, saved);
  await observe?.('crumb-under-wrong-cup');
}
async function findGuest(p, press, observe) {
  if ((await phase(p)) === 'hide') await wrong(p, press);
  const { round } = await roundPlan(p),
    guest = guests.get(p)[round];
  await press(p.locator(action('look')));
  assert.equal(await phase(p), 'review');
  assert.equal(
    await p.locator('[data-peek-found-toy]').getAttribute('href'),
    guest.picture,
  );
  const path = [];
  for (let n = 0; n < 5; n++) {
    const cup = (await positions(p)).find((c) => c.identity === guest.carrier);
    path.push(cup.point);
    if (n < 4) await press(p.locator(action('forward')));
  }
  guest.path = path;
  assert.equal(await phase(p), 'guess');
  await press(p.locator('[data-peek-slot="' + guest.correct + '"]'));
  assert.equal(await phase(p), 'found');
  assert.equal(
    await p.locator('[data-peek-found-toy]').getAttribute('href'),
    guest.picture,
  );
  await observe?.(round ? 'second-guest-found' : 'first-guest-found');
  await press(p.locator(action('next')));
}
export const peekaboo = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(p) {
    await p
      .locator(root + '[data-peek-phase="hide"][data-peek-round="0"]')
      .waitFor();
    assert.equal(
      await p.locator(root).getAttribute('data-peek-order'),
      '0,1,2',
    );
  },
  wrong,
  async first(p, press, observe) {
    await findGuest(p, press, observe);
    assert.equal(await phase(p), 'hide');
    assert.equal(
      await p.locator(root).getAttribute('data-peek-order'),
      '2,0,1',
    );
  },
  async finish(p, press, observe) {
    await findGuest(p, press, observe);
    assert.equal(await phase(p), 'tea');
    for (const [i, guest] of guests.get(p).entries()) {
      await press(p.locator('[data-peek-seat="' + i + '"]'));
      const tray = p.locator('[data-peek-tray="' + i + '"]');
      assert.equal(
        +(await tray.getAttribute('data-peek-guest-cup')),
        guest.carrier,
      );
      assert.equal(
        await tray.locator(':scope > image').getAttribute('href'),
        guest.picture,
      );
      const trace = (await tray.getAttribute('data-peek-track'))
        .split(' ')
        .map((row) => row.split(',').map(Number));
      assert.equal(trace.length, 33);
      assert.deepEqual(
        [0, 8, 16, 24, 32].map((n) => trace[n]),
        guest.path,
      );
      for (let n = 0; n < 4; n++)
        await press(p.locator('[data-peek-seat="' + i + '"]'));
      assert.equal(
        +(await p.locator(root).getAttribute('data-peek-party-at')),
        1,
      );
    }
    await observe?.('two-personal-tea-trays');
  },
};
