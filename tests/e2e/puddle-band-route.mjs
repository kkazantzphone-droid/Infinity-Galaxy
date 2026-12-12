import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-band-root]',
  field = '[data-band-field]',
  action = (k) => '[data-band-action="' + k + '"]',
  baton = '[data-band-baton]';
const val = (p, k) => p.locator(root).getAttribute('data-' + k),
  btn = (p, f, k) => f(p.locator(action(k)));
async function score(p) {
  return p.locator('[data-band-slot][data-voice]').evaluateAll((els) =>
    els.map((e) => ({
      voice: e.dataset.voice,
      a: Number(e.dataset.amplitude),
      ms: Number(e.dataset.interval),
      x: Number(e.dataset.x),
      y: Number(e.dataset.peak),
    })),
  );
}
async function drag(p, moves, { final, cancel = false } = {}) {
  const b = p.locator(baton),
    origin = {
      x: Number(await b.getAttribute('data-x')),
      y: Number(await b.getAttribute('data-y')),
    },
    svg = p.locator(field);
  await svg.scrollIntoViewIfNeeded();
  const pts = await svg.evaluate(
    (e, vs) =>
      vs.map((v) => {
        const a = new window.DOMPoint(v.x, v.y).matrixTransform(
          e.getScreenCTM(),
        );
        return { x: a.x, y: a.y };
      }),
    [origin, ...moves],
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    cdp = touch ? await p.context().newCDPSession(p) : null;
  const finger = (type, pt) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: pt ? [{ ...pt, radiusX: 2, radiusY: 2 }] : [],
    });
  try {
    if (cdp) await finger('touchStart', pts[0]);
    else {
      await p.mouse.move(pts[0].x, pts[0].y);
      await p.mouse.down();
    }
    for (const pt of pts.slice(1)) {
      if (cdp) await finger('touchMove', pt);
      else await p.mouse.move(pt.x, pt.y, { steps: 2 });
    }
    if (final) {
      await svg.evaluate(
        () =>
          new Promise((resolve) =>
            window.requestAnimationFrame(() =>
              window.requestAnimationFrame(resolve),
            ),
          ),
      );
      await final();
    }
    if (cdp) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (cdp) await cdp.detach();
  }
}
async function live(p, f, v, y) {
  const x = { frog: 222, bird: 435, both: 321 }[v];
  if (f === keyboardPress) {
    await btn(p, f, v);
    const accent = p.locator(action('accent')),
      desired = y < 210 ? 104 : 44;
    if (Number(await accent.getAttribute('data-amplitude')) !== desired)
      await f(accent);
    await btn(p, f, 'up');
    assert.equal(await val(p, 'prepared'), 'true');
    await btn(p, f, 'down');
    const got = (await score(p)).at(-1);
    assert.equal(got.a, desired);
    assert.equal(got.voice, v);
    return got;
  }
  await drag(
    p,
    [
      { x, y },
      { x, y: y + 14 },
      { x, y: 292 },
    ],
    {
      final: async () => {
        const got = (await score(p)).at(-1);
        assert.equal(got.voice, v);
        assert.ok(Math.abs(got.a - (280 - y)) < 1.6);
        assert.ok(Math.abs(got.x - x) < 1.6);
        assert.ok(
          Math.abs(
            Number(await p.locator(baton).getAttribute('data-y')) - 292,
          ) < 1.6,
        );
      },
    },
  );
  return (await score(p)).at(-1);
}
async function display(p, b) {
  const got = await p.locator(field).evaluate((el) => ({
    frog: Number(
      el.querySelector('[data-band-player="frog"]').dataset.strength,
    ),
    bird: Number(
      el.querySelector('[data-band-player="bird"]').dataset.strength,
    ),
    quiet: !!el.querySelector('[data-band-silence]'),
  }));
  checkDisplay(got, b);
}
function checkDisplay(got, b) {
  assert.equal(got.quiet, b.voice === 'rest');
  for (const name of ['frog', 'bird'])
    assert.equal(got[name], b.voice === name || b.voice === 'both' ? b.a : 0);
}
async function chooseLead(p) {
  return (await atStoryHarbour(p)) ? 'frog' : 'bird';
}
async function wrong(p, f) {
  if (f !== keyboardPress) {
    await drag(p, [
      { x: 224, y: 300 },
      { x: 430, y: 300 },
    ]);
    assert.equal(await val(p, 'notice'), 'side');
    assert.equal((await score(p)).length, 0);
    if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
      await drag(p, [{ x: 220, y: 196 }], { cancel: true });
      assert.equal((await score(p)).length, 0);
    }
  }
  await btn(p, f, 'bird');
  await btn(p, f, 'up');
  await btn(p, f, 'down');
  assert.equal(await val(p, 'notice'), 'leader');
  assert.equal((await score(p)).length, 0);
}
async function record(p, f, l, first) {
  await btn(p, f, l + '-song');
  const v = await live(p, f, l, first ? 182 : 231);
  await display(p, v);
  if (first) {
    const pair = await live(p, f, 'both', 223);
    await display(p, pair);
    assert.ok(pair.ms >= 350 && pair.ms <= 2000);
  }
  const interval = p.locator(action('interval'));
  if (
    Number(await interval.getAttribute('data-interval')) !==
    (first ? 1200 : 550)
  )
    await f(interval);
  await btn(p, f, 'rest');
  const quiet = (await score(p)).at(-1);
  assert.equal(quiet.voice, 'rest');
  assert.equal(quiet.a, 0);
  await display(p, quiet);
  if (first) {
    await btn(p, f, 'undo');
    assert.equal((await score(p)).length, 2);
    await btn(p, f, 'rest');
  } else {
    const other = await live(p, f, l === 'bird' ? 'frog' : 'bird', 168);
    await display(p, other);
  }
  const before = await score(p);
  assert.ok(await p.locator(action('keep')).isEnabled());
  await btn(p, f, 'keep');
  return before;
}
async function first(p, f) {
  const l = await chooseLead(p);
  await record(p, f, l, true);
  assert.equal(await val(p, 'order'), l);
  assert.notEqual(await val(p, 'lead'), l);
}
async function finish(p, f) {
  const old = await val(p, 'order'),
    l = old === 'bird' ? 'frog' : 'bird';
  const second = await record(p, f, l, false);
  assert.equal(await val(p, 'order'), old + ',' + l);
  await btn(p, f, 'concert');
  assert.equal(await val(p, 'phase'), 'concert');
  const reduced = await p.evaluate(
    () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
  );
  for (const lead of [l, old]) {
    // Sample the players and highlighted note in the same rendered beat.
    // The automatic concert keeps playing while the test driver reads it.
    const recording = await p.locator(root).evaluateHandle((board, lead) => {
      const frames = new Map();
      const observer = new window.MutationObserver(() => {
        const index = Number(board.dataset.index);
        if (board.dataset.playing !== lead || index < 0 || frames.has(index))
          return;
        const strength = (name) =>
          Number(
            board.querySelector('[data-band-player="' + name + '"]').dataset
              .strength,
          );
        const lit = board.querySelector('[data-band-slot="' + index + '"]')
          ?.dataset.lit;
        frames.set(index, {
          frog: strength('frog'),
          bird: strength('bird'),
          quiet: !!board.querySelector('[data-band-silence]'),
          lit,
        });
      });
      observer.observe(board, {
        attributes: true,
        childList: true,
        subtree: true,
      });
      return { observer, frames };
    }, lead);
    await btn(p, f, lead + '-song');
    const actual = await score(p);
    if (lead === l) assert.deepEqual(actual, second);
    else
      assert.deepEqual(
        actual.map((b) => b.voice),
        [old, 'both', 'rest'],
      );
    if (reduced) {
      for (let i = 0; i < actual.length; i++) {
        await p.locator(root + '[data-index="' + i + '"]').waitFor();
        await btn(p, f, 'next');
      }
    }
    await p.locator(root + '[data-playing=""]').waitFor();
    const frames = await recording.evaluate(({ observer, frames }) => {
      observer.disconnect();
      return Array.from(frames.entries());
    });
    await recording.dispose();
    assert.deepEqual(
      frames.map(([i]) => i),
      actual.map((_, i) => i),
    );
    for (const [i, frame] of frames) {
      checkDisplay(frame, actual[i]);
      assert.equal(frame.lit, 'true');
    }
  }
}
export const band = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root).waitFor();
    assert.equal(await val(p, 'phase'), 'pond');
    assert.equal(await val(p, 'order'), '');
    assert.equal(await p.locator('[data-band-cue="lift"]').count(), 1);
    assert.equal((await score(p)).length, 0);
  },
  wrong,
  first,
  finish,
};
