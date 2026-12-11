import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-printshop]';
const button = (name) => 'button[data-print-action="' + name + '"]';
const pressAction = (p, press, name) => press(p.locator(button(name)));
const val = (p, key) => p.locator(root).getAttribute('data-print-' + key);
const asNumber = async (p, key) => Number(await val(p, key));
const ready = (p, id) =>
  p.locator(root + '[data-print-phase="' + id + '"]').waitFor();
const swap = async (p) => {
  const codes = p.locator('[data-flight-code]');
  return (
    (await codes.count()) > 0 &&
    (await codes.first().textContent()) !== 'IG1-H-0-D'
  );
};
async function drag(p, from, to) {
  const area = p.locator('[data-print-table]');
  await area.scrollIntoViewIfNeeded();
  const points = await area.evaluate(
    (svg, { from, to }) =>
      Array.from({ length: 9 }, (_, i) => {
        const at = i / 8,
          pt = new window.DOMPoint(
            from.x + (to.x - from.x) * at,
            from.y + (to.y - from.y) * at,
          ).matrixTransform(svg.getScreenCTM());
        return { x: pt.x, y: pt.y };
      }),
    { from, to },
  );
  if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
    const c = await p.context().newCDPSession(p);
    try {
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [points[0]],
      });
      for (const pt of points.slice(1))
        await c.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [pt],
        });
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await c.detach();
    }
  } else {
    await p.mouse.move(points[0].x, points[0].y);
    await p.mouse.down();
    for (const pt of points.slice(1)) await p.mouse.move(pt.x, pt.y);
    await p.mouse.up();
  }
}
async function rollBy(p, press, steps) {
  if (press === keyboardPress) {
    for (let i = 0; i < Math.abs(steps); i++)
      await pressAction(p, press, steps > 0 ? 'right' : 'left');
    return;
  }
  const start = await asNumber(p, 'roller-x'),
    end = Math.max(-112, Math.min(112, start + steps * 46));
  const point = (x) => ({ x: 304 + x * 1.7, y: 231 });
  await drag(p, point(start), point(end));
  assert.ok(Math.abs((await asNumber(p, 'roller-x')) - end) < 2);
}
async function markOnPaper(p, motif) {
  const node = p.locator('[data-print-impression="' + motif + '"]');
  return node.evaluate((el) => ({
    at: el.getAttribute('transform'),
    bands: [...el.querySelectorAll('[data-print-band]')].map((r) => [
      r.getAttribute('data-print-band'),
      Number(r.getAttribute('x')),
      Number(r.getAttribute('width')),
    ]),
  }));
}
async function makeMark(p, press, motif) {
  assert.equal(await val(p, 'motif'), motif);
  const reverse = await swap(p),
    fish = motif === 'fish';
  const base = reverse === fish ? 'coral' : 'lagoon',
    stripe = base === 'coral' ? 'lagoon' : 'coral';
  const colour = (ink) => press(p.locator('[data-print-ink="' + ink + '"]'));
  await colour(base);
  await rollBy(p, press, 4);
  await colour(stripe);
  await rollBy(p, press, -1);
  assert.ok(Math.abs((await asNumber(p, 'width')) - 171) < 2);
  await pressAction(p, press, 'turn');
  await ready(p, 'place');
  const start = { x: await asNumber(p, 'x'), y: await asNumber(p, 'y') };
  const dx = reverse ? -32 : 32,
    dy = fish ? -28 : 28;
  if (press === keyboardPress) {
    await pressAction(p, press, dx < 0 ? 'west' : 'east');
    await pressAction(p, press, dy < 0 ? 'north' : 'south');
  } else await drag(p, start, { x: start.x + dx, y: start.y + dy });
  const x = await asNumber(p, 'x'),
    y = await asNumber(p, 'y');
  assert.ok(Math.abs(x - start.x - dx) < 2 && Math.abs(y - start.y - dy) < 2);
  await pressAction(p, press, 'pull');
  await ready(p, 'proof');
  const mark = await markOnPaper(p, motif);
  assert.match(mark.at, /scale\(-1 1\)/);
  assert.ok(mark.at.startsWith('translate(' + x + ' ' + y + ')'));
  assert.deepEqual(
    mark.bands.map((b) => b[0]),
    [base, stripe],
  );
  return mark;
}
export const printshop = {
  root,
  home: button('home'),
  replay: button('replay'),
  keyboardPress,
  async start(p) {
    await ready(p, 'ink');
    assert.equal(await val(p, 'motif'), 'fish');
    assert.equal(await asNumber(p, 'width'), 0);
    await p.locator('[data-print-cue]').waitFor();
    await p.locator('[data-print-table]').waitFor();
  },
  async wrong(p, press) {
    await pressAction(p, press, 'turn');
    await pressAction(p, press, 'pull');
    await ready(p, 'proof');
    assert.equal((await markOnPaper(p, 'fish')).bands.length, 0);
    assert.ok(await p.locator(button('keep')).isDisabled());
    await pressAction(p, press, 'more');
    await ready(p, 'ink');
  },
  async first(p, press) {
    await makeMark(p, press, 'fish');
    await pressAction(p, press, 'keep');
    await ready(p, 'ink');
    assert.equal(await val(p, 'motif'), 'shell');
  },
  async finish(p, press) {
    await pressAction(p, press, 'turn');
    const fish = await markOnPaper(p, 'fish');
    await pressAction(p, press, 'pull');
    await pressAction(p, press, 'more');
    const shell = await makeMark(p, press, 'shell');
    await pressAction(p, press, 'hang');
    await ready(p, 'line');
    assert.deepEqual(await markOnPaper(p, 'fish'), fish);
    assert.deepEqual(await markOnPaper(p, 'shell'), shell);
    assert.ok(await p.locator(button('replay')).isEnabled());
  },
};
