import assert from 'node:assert/strict';

const root = '[data-star-harp]';
const strings = ['moon', 'leaf', 'star'];
const tones = {
  moon: { x: 272, y: 90, start: 3, target: 1, hz: 196 },
  leaf: { x: 350, y: 130, start: 1, target: 3, hz: 246.94 },
  star: { x: 428, y: 170, start: 4, target: 2, hz: 329.63 },
};
const attr = (p, name) => p.locator(root).getAttribute('data-harp-' + name);
const scene = (p) => p.locator('[data-harp-scene]');
const peg = (p, id) => p.locator('[data-harp-peg="' + id + '"]');
const string = (p, id) => p.locator('path[data-harp-string="' + id + '"]');
const action = (p, name) =>
  p.locator('button[data-harp-action="' + name + '"]');
const selection = (p, id) => p.locator('button[data-harp-select="' + id + '"]');
const phase = (p, name) =>
  p.locator(root + '[data-harp-phase="' + name + '"]').waitFor();
const touch = (p) => p.evaluate(() => navigator.maxTouchPoints > 0);

async function keyboardPress(b) {
  const p = b.page(),
    limit = (await p.locator('button,select,[tabindex]').count()) + 4;
  for (let i = 0; i < limit; i++) {
    if (await b.evaluate((el) => el === el.ownerDocument.activeElement)) {
      await p.keyboard.press('Space');
      return;
    }
    await p.keyboard.press('Tab');
  }
  assert.fail('Tab did not reach ' + b);
}

async function stroke(p, points, held) {
  const instrument = scene(p);
  await instrument.scrollIntoViewIfNeeded();
  const coords = await instrument.evaluate(
    (svg, path) =>
      path.map(([x, y]) => {
        const q = svg.createSVGPoint();
        q.x = x;
        q.y = y;
        const pt = q.matrixTransform(svg.getScreenCTM());
        return { x: pt.x, y: pt.y };
      }),
    points,
  );
  if (await touch(p)) {
    const session = await p.context().newCDPSession(p);
    try {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [coords[0]],
      });
      for (const xy of coords.slice(1))
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [xy],
        });
      if (held) await held();
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await session.detach();
    }
  } else {
    await p.mouse.move(coords[0].x, coords[0].y);
    await p.mouse.down();
    for (const xy of coords.slice(1)) await p.mouse.move(xy.x, xy.y);
    if (held) await held();
    await p.mouse.up();
  }
}

export async function dial(p, id) {
  return peg(p, id).evaluate((g) => ({
    tension: Number(g.dataset.harpTension),
    tuned: g.dataset.harpTuned === 'true',
    rotation: g.querySelector('[data-harp-dial]').getAttribute('transform'),
  }));
}
export async function tunePeg(p, press, id, target = tones[id].target) {
  const before = await dial(p, id),
    difference = target - before.tension;
  if (press === keyboardPress) {
    await press(selection(p, id));
    for (let i = 0; i < Math.abs(difference); i++)
      await press(action(p, difference > 0 ? 'higher' : 'lower'));
  } else if (difference !== 0) {
    const { x, y } = tones[id];
    await stroke(
      p,
      Array.from({ length: 15 }, (_, i) => {
        const a = ((i / 14) * difference * 48 * Math.PI) / 180;
        return [x + 17 * Math.cos(a), y + 17 * Math.sin(a)];
      }),
    );
  }
  const after = await dial(p, id);
  assert.equal(after.tension, target);
  if (difference) assert.notEqual(after.rotation, before.rotation);
  return after;
}

export async function pluck(p, press, id) {
  if (press === keyboardPress) {
    await press(selection(p, id));
    await press(action(p, 'pluck'));
    return;
  }
  const { x } = tones[id],
    line = string(p, id);
  const before = await line.getAttribute('d');
  await stroke(
    p,
    Array.from({ length: 8 }, (_, i) => [x - 8 + i * 5, 225]),
    async () => {
      assert.notEqual(
        await line.getAttribute('d'),
        before,
        'Pulling the real string should bend its visible path.',
      );
    },
  );
}

export async function wave(p, kind) {
  return p.locator('path[data-harp-wave="' + kind + '"]').evaluate((path) => {
    const length = path.getTotalLength(),
      samples = [];
    for (let i = 0; i <= 24; i++) {
      const x = (192 * i) / 24;
      let a = 0,
        b = length;
      for (let j = 0; j < 20; j++) {
        const m = (a + b) / 2;
        if (path.getPointAtLength(m).x < x) a = m;
        else b = m;
      }
      samples.push(path.getPointAtLength((a + b) / 2).y);
    }
    return { hz: Number(path.dataset.harpHz), samples };
  });
}
export async function checkPitch(p, id, matched) {
  const [a, b] = await Promise.all([wave(p, 'played'), wave(p, 'target')]);
  assert.ok(Math.abs(b.hz - tones[id].hz) < 0.1);
  for (const trace of [a, b]) {
    const error = Math.max(
      ...trace.samples.map((y, i) =>
        Math.abs(y + 10 * Math.sin((2 * Math.PI * trace.hz * 0.012 * i) / 24)),
      ),
    );
    assert.ok(
      error < 0.4,
      'Each drawn wave must represent its pitch over the 12 ms window.',
    );
  }
  const difference = Math.max(
    ...a.samples.map((v, i) => Math.abs(v - b.samples[i])),
  );
  if (matched) {
    assert.ok(Math.abs(a.hz - b.hz) < 0.1);
    assert.ok(difference < 0.2, 'Tuned waves should have the same rhythm.');
  } else {
    assert.ok(Math.abs(a.hz - b.hz) > 10);
    assert.ok(
      difference > 4,
      'An out-of-tune string must produce a visibly different trace.',
    );
  }
  return { played: a, target: b };
}

export async function score(p) {
  return p.locator('[data-harp-note]').evaluateAll((notes) =>
    notes.map((n) => ({
      id: n.dataset.harpTone,
      hz: Number(n.dataset.harpHz),
    })),
  );
}
async function order(p, press) {
  return press === keyboardPress || (await touch(p))
    ? ['star', 'moon', 'leaf']
    : ['moon', 'leaf', 'star'];
}
async function match(p, press, id, last = false) {
  await tunePeg(p, press, id);
  assert.equal(
    (await dial(p, id)).tuned,
    false,
    'Turning alone should not confirm the note.',
  );
  await pluck(p, press, id);
  if (!last) {
    await checkPitch(p, id, true);
    assert.equal((await dial(p, id)).tuned, true);
  }
}

export const harp = {
  root,
  home: '[data-harp-action="home"]',
  replay: '[data-harp-action="replay"]',
  keyboardPress,
  async start(p) {
    await phase(p, 'tune');
    for (const id of strings) {
      const s = await dial(p, id);
      assert.equal(s.tension, tones[id].start);
      assert.equal(s.tuned, false);
    }
    assert.equal(
      await action(p, 'sound').getAttribute('aria-pressed'),
      'false',
    );
  },
  async wrong(p, press) {
    for (const id of strings) {
      await pluck(p, press, id);
      await checkPitch(p, id, false);
      assert.equal((await dial(p, id)).tuned, false);
    }
  },
  async first(p, press) {
    await match(p, press, (await order(p, press))[0]);
  },
  async finish(p, press) {
    const [a, b, c] = await order(p, press);
    await pluck(p, press, b);
    await checkPitch(p, b, false);
    assert.equal((await dial(p, a)).tuned, true);
    await match(p, press, b);
    await match(p, press, c, true);
    await phase(p, 'compose');
    assert.deepEqual(await score(p), []);
    await pluck(p, press, a);
    await pluck(p, press, b);
    await press(action(p, 'undo'));
    assert.deepEqual(
      (await score(p)).map((n) => n.id),
      [a],
    );
    for (const id of [c, b, a]) await pluck(p, press, id);
    const expected = await score(p);
    assert.deepEqual(
      expected.map((n) => n.id),
      [a, c, b, a],
    );
    for (const n of expected) assert.ok(Math.abs(n.hz - tones[n.id].hz) < 0.1);
    const art = p.locator('[data-harp-art]'),
      initial = await art.getAttribute('src');
    await press(action(p, 'play'));
    await phase(p, 'concert');
    await art.evaluate((img) => img.decode());
    assert.notEqual(await art.getAttribute('src'), initial);
    await p.locator(root + '[data-harp-current="0"]').waitFor();
    for (const i of [0, 1, 2, 3]) {
      if (i && (await action(p, 'next').isVisible()))
        await press(action(p, 'next'));
      await p.locator(root + '[data-harp-current="' + i + '"]').waitFor();
      const current = p.locator(
        '[data-harp-note="' + i + '"][aria-current="step"] svg path',
      );
      const dream = p.locator(
        '[data-harp-dream="' + expected[i].id + '"] > g path',
      );
      assert.equal(
        await dream.getAttribute('d'),
        await current.getAttribute('d'),
      );
    }
    await press(action(p, 'again'));
    assert.equal(await attr(p, 'current'), '0');
    assert.deepEqual(await score(p), expected);
    await action(p, 'replay').waitFor();
  },
};
