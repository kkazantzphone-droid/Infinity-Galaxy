import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-rain-garden]';
const btn = (name) => 'button[data-garden-action="' + name + '"]';
const tile = (p, i) => p.locator('button[data-garden-cell="' + i + '"]');
const pressAction = (p, press, name) => press(p.locator(btn(name)));
const val = (p, id) => p.locator(root).getAttribute('data-garden-' + id);
const initial = [4, 6, 5, 6, 4, 1, 4, 3, 4, 1, 0, 3, 5, 3, 0];
const total = initial.reduce((x, y) => x + y, 0);
const land = async (p) => (await val(p, 'land')).split(',').map(Number);
const fromMap = async (p) => {
  const code = p.locator('[data-flight-code]');
  return (
    (await code.count()) > 0 &&
    (await code.first().textContent()) !== 'IG1-H-0-D'
  );
};
async function paths(p, name) {
  return p
    .locator('[data-garden-' + name + ']')
    .evaluateAll((nodes) =>
      nodes.map((el) => [el.getAttribute('data-path'), el.getAttribute('d')]),
    );
}
async function shift(p, press, from, to) {
  const before = await land(p);
  if (press === keyboardPress) {
    await press(tile(p, from));
    await p.locator(root + '[data-garden-held="' + from + '"]').waitFor();
    assert.equal((await land(p)).reduce((x, y) => x + y, 0) + 1, total);
    await press(tile(p, to));
  } else {
    await tile(p, from).scrollIntoViewIfNeeded();
    const [a, b] = await Promise.all(
      [from, to].map(async (id) => {
        const r = await tile(p, id).boundingBox();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      }),
    );
    if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
      const c = await p.context().newCDPSession(p);
      try {
        await c.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [a],
        });
        for (let i = 1; i <= 5; i++)
          await c.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [
              {
                x: a.x + ((b.x - a.x) * i) / 5,
                y: a.y + ((b.y - a.y) * i) / 5,
              },
            ],
          });
        await c.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        });
      } finally {
        await c.detach();
      }
    } else {
      await p.mouse.move(a.x, a.y);
      await p.mouse.down();
      await p.mouse.move(b.x, b.y, { steps: 6 });
      await p.mouse.up();
    }
  }
  const expected = before.slice();
  expected[from]--;
  expected[to]++;
  await p
    .locator(
      root +
        '[data-garden-land="' +
        expected.join(',') +
        '"][data-garden-held=""]',
    )
    .waitFor();
  assert.equal(
    (await land(p)).reduce((x, y) => x + y, 0),
    total,
  );
}
export const garden = {
  root,
  home: btn('home'),
  replay: btn('replay'),
  keyboardPress,
  async start(p) {
    await p
      .locator(root + '[data-garden-phase="dig"][data-garden-feedback="ready"]')
      .waitFor();
    assert.deepEqual(await land(p), initial);
    assert.equal(await val(p, 'watered'), '');
    assert.equal(await p.locator('[data-garden-cue]').count(), 2);
  },
  async wrong(p, press) {
    await pressAction(p, press, 'rain');
    await p.locator(root + '[data-garden-feedback="pond"]').waitFor();
    assert.deepEqual(
      (await paths(p, 'flow')).map((v) => v[0]),
      ['2,7'],
    );
    assert.equal(await val(p, 'watered'), '');
    await press(tile(p, 10));
    await p.locator(root + '[data-garden-feedback="protected"]').waitFor();
    assert.deepEqual(await land(p), initial);
    await press(tile(p, 7));
    await p.locator(root + '[data-garden-held="7"]').waitFor();
    assert.ok(await p.locator(btn('rain')).isDisabled());
    await pressAction(p, press, 'undo');
    assert.deepEqual(await land(p), initial);
  },
  async first(p, press) {
    const map = await fromMap(p);
    for (const n of map ? [12, 12, 13] : [6]) await shift(p, press, n, 0);
    await pressAction(p, press, 'rain');
    const who = map ? '14' : '10';
    await p.locator(root + '[data-garden-watered="' + who + '"]').waitFor();
    assert.equal(
      (await paths(p, 'earned'))[0][0],
      map ? '2,7,12,13,14' : '2,7,6,5,10',
    );
    assert.equal(
      await p
        .locator('[data-garden-tree="' + who + '"]')
        .getAttribute('data-blooming'),
      'true',
    );
  },
  async finish(p, press) {
    const map = await fromMap(p);
    await shift(p, press, map ? 11 : 8, 4);
    await pressAction(p, press, 'rain');
    await p.locator(root + '[data-garden-feedback="both"]').waitFor();
    const ready = await land(p),
      tracks = await paths(p, 'earned');
    assert.ok(
      tracks.some(([r]) => r === (map ? '2,7,12,11,10' : '2,7,8,9,14')),
    );
    await pressAction(p, press, 'finish');
    await p.locator(root + '[data-garden-phase="bloom"]').waitFor();
    assert.deepEqual(await land(p), ready);
    assert.deepEqual(await paths(p, 'earned'), tracks);
    assert.equal(
      await p.locator('[data-garden-tree][data-blooming="true"]').count(),
      2,
    );
  },
};
