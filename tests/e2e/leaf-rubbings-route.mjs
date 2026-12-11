import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-leaf-field]';
const scene = '[data-leaf-scene]';
const action = (id) => '[data-leaf-action="' + id + '"]';
const use = (p, press, id) => press(p.locator(action(id)));
const attr = (p, id) => p.locator(root).getAttribute('data-leaf-' + id);
const firstPages = new WeakMap();

export async function leafStroke(
  page,
  from,
  to,
  { held, cancel = false } = {},
) {
  const field = page.locator(scene);
  await field.scrollIntoViewIfNeeded();
  const [a, b] = await field.evaluate(
    (el, pair) =>
      pair.map(([x, y]) => {
        const point = new window.DOMPoint(x, y).matrixTransform(
          el.getScreenCTM(),
        );
        return { x: point.x, y: point.y };
      }),
    [from, to],
  );
  const touch = await page.evaluate(() => window.navigator.maxTouchPoints > 0);
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  const finger = (type, pt) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: pt ? [pt] : [],
    });
  try {
    if (cdp) await finger('touchStart', a);
    else {
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
    }
    for (let i = 1; i <= 8; i++) {
      const pt = {
        x: a.x + ((b.x - a.x) * i) / 8,
        y: a.y + ((b.y - a.y) * i) / 8,
      };
      if (cdp) await finger('touchMove', pt);
      else await page.mouse.move(pt.x, pt.y);
    }
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          window.requestAnimationFrame(() =>
            window.requestAnimationFrame(resolve),
          ),
        ),
    );
    if (held) await held();
    if (cdp) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await page.mouse.up();
  } finally {
    if (cdp) await cdp.detach();
  }
}
export function impression(page, kind) {
  return page
    .locator('[data-leaf-ink="' + kind + '"] [data-leaf-pigment]')
    .evaluateAll((paths) =>
      paths.map((el) => [
        el.getAttribute('d'),
        el.getAttribute('stroke'),
        el.getAttribute('opacity'),
        el.getAttribute('data-leaf-relief'),
      ]),
    );
}
function waxTracks(page, scope = '') {
  return page
    .locator(scope + ' [data-leaf-wax-tracks] path')
    .evaluateAll((paths) =>
      paths.map((el) => [
        el.getAttribute('d'),
        el.getAttribute('stroke'),
        el.getAttribute('stroke-width'),
        el.getAttribute('opacity'),
      ]),
    );
}
async function tuck(page, press, where) {
  if ((await attr(page, 'phase')) === 'place') {
    if (press === keyboardPress) await use(page, press, 'tuck');
    else await leafStroke(page, [101, 290], where);
  }
  assert.equal(await attr(page, 'phase'), 'rub');
  return (
    await page.locator('[data-leaf-centre]').getAttribute('data-leaf-centre')
  )
    .split(',')
    .map(Number);
}
async function fill(page, press, kind, where, colour) {
  const [x, y] = await tuck(page, press, where);
  await use(page, press, 'side');
  await use(page, press, colour);
  if (press !== keyboardPress)
    await leafStroke(page, [x - 98, y + 12], [x + 98, y + 12]);
  else await use(page, press, 'across');
  assert.ok((await impression(page, kind)).length > 0);
  await use(page, press, colour === 'teal' ? 'plum' : 'teal');
  for (let i = 0; i < 5; i++) await use(page, press, 'across');
  const paint = await impression(page, kind);
  assert.deepEqual(
    new Set(paint.map((item) => item[3])),
    new Set(['vein', 'margin']),
  );
  const tracks = await waxTracks(page);
  assert.ok(new Set(paint.map((item) => item[1])).size > 1);
  assert.equal(await attr(page, 'note'), 'enough');
  await use(page, press, 'keep');
  return { paint, tracks };
}
export const leaf = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(page) {
    assert.equal(await attr(page, 'phase'), 'place');
    assert.equal(await attr(page, 'kind'), 'maple');
    assert.equal(await attr(page, 'filed'), '0');
  },
  async wrong(page, press, observe) {
    const at = await atStoryHarbour(page);
    await tuck(page, press, at ? [268, 201] : [325, 225]);
    await use(page, press, 'keep');
    assert.equal(await attr(page, 'note'), 'more');
    if (press !== keyboardPress) {
      await leafStroke(page, [78, 96], [146, 96]);
      assert.equal(await attr(page, 'note'), 'bare');
      assert.ok(await page.locator('[data-leaf-wax-tracks] path').count());
      assert.deepEqual(await impression(page, 'maple'), []);
    }
    await use(page, press, 'peek');
    assert.equal(await attr(page, 'lifted'), 'true');
    await observe?.('under-the-unfinished-paper');
    await use(page, press, 'peek');
    assert.equal(await attr(page, 'lifted'), 'false');
  },
  async first(page, press, observe) {
    const harbour = await atStoryHarbour(page);
    const paint = await fill(
      page,
      press,
      'maple',
      harbour ? [268, 201] : [325, 225],
      harbour ? 'teal' : 'plum',
    );
    firstPages.set(page, paint);
    assert.equal(await attr(page, 'phase'), 'place');
    assert.equal(await attr(page, 'kind'), 'beech');
    assert.equal(await attr(page, 'filed'), '1');
    await observe?.('first-leaf-in-the-album');
  },
  async finish(page, press, observe) {
    const harbour = await atStoryHarbour(page);
    const beech = await fill(
      page,
      press,
      'beech',
      harbour ? [310, 216] : [237, 203],
      harbour ? 'plum' : 'teal',
    );
    assert.equal(await attr(page, 'phase'), 'book');
    const maple = firstPages.get(page);
    assert.ok(maple);
    for (const [kind, sheet] of [
      ['maple', maple],
      ['beech', beech],
    ]) {
      const saved = '[data-leaf-page="' + kind + '"]';
      assert.deepEqual(await impression(page, kind), sheet.paint);
      assert.deepEqual(await waxTracks(page, saved), sheet.tracks);
      await use(page, press, kind);
      assert.equal(await attr(page, 'wide'), 'true');
      assert.deepEqual(await impression(page, kind), sheet.paint);
      assert.deepEqual(await waxTracks(page, saved), sheet.tracks);
      await use(page, press, 'whole');
    }
    assert.equal(await page.locator('[data-leaf-page]').count(), 2);
    await observe?.('both-original-relief-drawings');
  },
};
