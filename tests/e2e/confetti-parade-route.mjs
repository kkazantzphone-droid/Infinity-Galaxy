import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-confetti-parade]',
  field = '[data-confetti-field]',
  action = (id) => '[data-confetti-action="' + id + '"]',
  piece = (k) => '[data-confetti-piece="' + k + '"]',
  balloon = '[data-confetti-balloon]',
  brass = '[data-confetti-ground]';
const btn = (p, f, id) => f(p.locator(action(id))),
  val = (p, sel, k) => p.locator(sel).getAttribute('data-' + k);
const near = (a, b, t = 0.12) =>
  assert.ok(Math.abs(a - b) < t, a + ' should be within ' + t + ' of ' + b);
async function xy(p, sel) {
  return {
    x: Number(await val(p, sel, 'x')),
    y: Number(await val(p, sel, 'y')),
  };
}
async function charge(p) {
  return Number(await val(p, root, 'confetti-charge'));
}
async function physical(p, what, target, cancel = false, held) {
  const from = await xy(p, what);
  const svg = p.locator(field);
  await svg.scrollIntoViewIfNeeded();
  const pts = await svg.evaluate(
    (el, { from, target }) =>
      Array.from({ length: 7 }, (_, i) => {
        const a = new window.DOMPoint(
          from.x + ((target.x - from.x) * i) / 6,
          from.y + ((target.y - from.y) * i) / 6,
        ).matrixTransform(el.getScreenCTM());
        return { x: a.x, y: a.y };
      }),
    { from, target },
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    c = touch ? await p.context().newCDPSession(p) : null;
  const finger = (t, a) =>
    c.send('Input.dispatchTouchEvent', {
      type: t,
      touchPoints: a ? [{ ...a, radiusX: 2, radiusY: 2 }] : [],
    });
  try {
    if (c) await finger('touchStart', pts[0]);
    else {
      await p.mouse.move(pts[0].x, pts[0].y);
      await p.mouse.down();
    }
    for (const pt of pts.slice(1)) {
      if (c) await finger('touchMove', pt);
      else await p.mouse.move(pt.x, pt.y);
    }
    if (held) {
      await svg.evaluate(
        () =>
          new Promise((r) =>
            window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
          ),
      );
      await held();
    }
    if (c) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (c) await c.detach();
  }
}
async function rub(p, f) {
  await btn(p, f, 'rub');
  await p.waitForFunction(
    () =>
      document.querySelector('[data-confetti-parade]').dataset
        .confettiHelper === 'idle',
  );
  near(await charge(p), 1, 0.001);
}
async function gather(p, f, k) {
  const target = await xy(p, piece(k));
  if (f === keyboardPress)
    await f(p.locator('[data-confetti-aim="' + k + '"]'));
  else {
    await physical(p, balloon, { x: target.x, y: 169 });
    await physical(p, balloon, { x: target.x, y: target.y - 56 });
  }
  assert.equal(await val(p, piece(k), 'state'), 'held');
}
async function drop(p, f, k) {
  if (f === keyboardPress) await btn(p, f, 'ground');
  else await physical(p, brass, await xy(p, balloon));
  near(await charge(p), 0, 0.0001);
  assert.ok(
    ['falling', 'pasted', 'free'].includes(await val(p, piece(k), 'state')),
  );
  if (
    await p.evaluate(
      () =>
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
    )
  )
    for (
      let i = 0;
      i < 8 &&
      (await p.locator('[data-confetti-piece][data-state="falling"]').count());
      i++
    )
      await btn(p, f, 'step');
  await p.waitForFunction(
    () =>
      !document.querySelector('[data-confetti-piece][data-state="falling"]'),
  );
}
async function place(p, f, k, flag, off) {
  await rub(p, f);
  await gather(p, f, k);
  if (f === keyboardPress) {
    await btn(p, f, flag);
    await btn(p, f, off > 0 ? 'right' : 'left');
  } else {
    const b = await xy(p, balloon);
    await physical(p, balloon, { x: b.x, y: 164 });
    await physical(p, balloon, {
      x: (flag === 'sun' ? 406 : 526) + off,
      y: 158 + off * 0.4,
    });
  }
  await drop(p, f, k);
  assert.equal(await val(p, piece(k), 'flag'), flag);
}
async function identity(p) {
  return p
    .locator('[data-confetti-piece][data-state="pasted"]')
    .evaluateAll((ns) =>
      ns
        .map((n) => ({
          kind: n.dataset.confettiPiece,
          flag: n.dataset.flag,
          x: +n.dataset.localX,
          y: +n.dataset.localY,
          a: +n.dataset.angle,
          d: n.querySelector('[data-confetti-paint]').getAttribute('d'),
          ink: n.querySelector('[data-confetti-paint]').getAttribute('fill'),
          local: n.getAttribute('transform'),
        }))
        .sort((a, b) => a.kind.localeCompare(b.kind)),
    );
}
const reverse = async (p, f) =>
  f === keyboardPress ||
  (await p
    .locator(root)
    .evaluate((n) => n.closest('[lang]')?.lang === 'el-GR'));
export const confetti = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator('[data-confetti-phase="booth"]').waitFor();
    await p.locator('[data-confetti-cue="rub"]').waitFor();
    near(await charge(p), 0);
    assert.equal(
      await p.locator('[data-state="free"][data-confetti-piece]').count(),
      4,
    );
  },
  async wrong(p, f) {
    if (f !== keyboardPress) {
      if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
        await physical(p, balloon, { x: 195, y: 112 }, true);
        near(await charge(p), 0, 0.005);
      }
      await physical(p, balloon, { x: 195, y: 112 }, false, async () =>
        near(await charge(p), 20 / 140, 0.025),
      );
    } else {
      await btn(p, f, 'right');
      near(await charge(p), 16 / 140, 0.001);
    }
    if (f === keyboardPress) await f(p.locator('[data-confetti-aim="star"]'));
    else await physical(p, balloon, { x: 120, y: 234 });
    assert.equal(await val(p, piece('star'), 'state'), 'free');
    await rub(p, f);
    await gather(p, f, 'star');
    if (f === keyboardPress) {
      await btn(p, f, 'up');
      await btn(p, f, 'up');
      await btn(p, f, 'right');
    } else await physical(p, balloon, { x: 147, y: 179 });
    await drop(p, f, 'star');
    assert.equal(await val(p, piece('star'), 'state'), 'free');
    const missed = await xy(p, piece('star'));
    assert.ok(Math.hypot(missed.x - 120, missed.y - 290) > 20);
  },
  async first(p, f) {
    const rev = await reverse(p, f);
    await place(
      p,
      f,
      rev ? 'moon' : 'star',
      rev ? 'moon' : 'sun',
      rev ? 5 : -5,
    );
  },
  async finish(p, f) {
    const rev = await reverse(p, f),
      preferred = rev ? 'star' : 'moon',
      flag = rev ? 'sun' : 'moon';
    const available = await p
      .locator('[data-confetti-piece][data-state="free"]')
      .evaluateAll((ns) => ns.map((n) => n.dataset.confettiPiece));
    const k = available.includes(preferred) ? preferred : available[0];
    assert.ok(k, 'a piece of tissue remains to decorate the other banner');
    await place(p, f, k, flag, rev ? -8 : 8);
    const before = await identity(p);
    assert.ok(before.length >= 2);
    await btn(p, f, 'parade');
    await p.locator('[data-confetti-phase="parade"]').waitFor();
    assert.deepEqual(await identity(p), before);
    for (const id of ['moon', 'sun']) {
      const cloth = p.locator('[data-confetti-cloth="' + id + '"]'),
        other = p.locator(
          '[data-confetti-cloth="' + (id === 'moon' ? 'sun' : 'moon') + '"]',
        );
      await btn(p, f, id);
      if (
        await p.evaluate(
          () =>
            window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
            !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
        )
      )
        await btn(p, f, 'step');
      await p.waitForFunction(
        (f) =>
          Math.abs(
            document
              .querySelector('[data-confetti-cloth="' + f + '"]')
              .transform.baseVal.consolidate().matrix.c,
          ) > 0.02,
        id,
      );
      near(
        await other.evaluate((n) => n.transform.baseVal.consolidate().matrix.c),
        0,
        0.001,
      );
      assert.deepEqual(await identity(p), before);
      await cloth.waitFor();
      if (f === keyboardPress) {
        while (await p.locator(action('step')).count()) await btn(p, f, 'step');
        assert.ok(
          await p
            .locator(action(id))
            .evaluate((n) => n === document.activeElement),
        );
      }
    }
  },
};
