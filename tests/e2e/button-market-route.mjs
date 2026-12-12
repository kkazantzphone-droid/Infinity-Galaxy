import assert from 'node:assert/strict';

const root = '[data-button-market]';
const action = (p, name) =>
  p.locator('button[data-market-action="' + name + '"]');
const offer = (p, id) => p.locator('button[data-market-offer="' + id + '"]');
const item = (p, id) => p.locator('button[data-market-item="' + id + '"]');
const phase = (p, name) =>
  p.locator(root + '[data-market-phase="' + name + '"]').waitFor();
const ingredients = {
  shell: ['feather', 'flower'],
  cone: ['flower'],
  leaf: ['feather', 'cone'],
  blue: ['spool'],
  tassel: ['spool'],
  coral: ['tassel'],
};
const opening = ['feather', 'flower', 'spool'];
const sorted = (items) => [...items].sort();
export async function inventory(p, place = 'owned') {
  return p
    .locator('[data-market-' + place + ']')
    .evaluateAll(
      (els, place) =>
        els.map((el) => el.getAttribute('data-market-' + place)).sort(),
      place,
    );
}
async function keyboardPress(button) {
  const p = button.page(),
    n = await p.locator('button,select,[tabindex]').count();
  for (let i = 0; i < n + 3; i++) {
    if (await button.evaluate((el) => el === el.ownerDocument.activeElement)) {
      await p.keyboard.press('Enter');
      return;
    }
    await p.keyboard.press('Tab');
  }
  assert.fail('Tab did not reach ' + button);
}
// Physical ports use the same public artwork as the player. Keyboard follows the labelled item controls.
export async function dragMaterial(p, source, destination) {
  await source.scrollIntoViewIfNeeded();
  async function centre(locator) {
    return locator.evaluate((el) => {
      const m = el.getScreenCTM();
      if (el.tagName.toLowerCase() === 'g') return { x: m.e, y: m.f };
      const b = el.getBBox(),
        point = new window.DOMPoint(
          b.x + b.width / 2,
          b.y + b.height / 2,
        ).matrixTransform(m);
      return { x: point.x, y: point.y };
    });
  }
  const from = await centre(source),
    to = await centre(destination);
  const path = Array.from({ length: 8 }, (_, i) => ({
    x: from.x + ((to.x - from.x) * i) / 7,
    y: from.y + ((to.y - from.y) * i) / 7,
  }));
  if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
    const c = await p.context().newCDPSession(p);
    try {
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [path[0]],
      });
      for (const xy of path.slice(1))
        await c.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [xy],
        });
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await c.detach();
    }
  } else {
    await p.mouse.move(from.x, from.y);
    await p.mouse.down();
    for (const xy of path.slice(1)) await p.mouse.move(xy.x, xy.y);
    await p.mouse.up();
  }
}
export async function deposit(p, press, id) {
  if (press === keyboardPress) await press(item(p, id));
  else
    await dragMaterial(
      p,
      p.locator('[data-market-owned="' + id + '"]'),
      p.locator('[data-market-cloth]'),
    );
  assert.ok((await inventory(p, 'placed')).includes(id));
}
export async function exchange(p, press, id, reverse = false) {
  const before = await inventory(p);
  await press(offer(p, id));
  if (
    (await p.locator(root).getAttribute('data-market-reverse')) !==
    String(reverse)
  )
    await press(action(p, 'reverse'));
  const pay = reverse ? [id] : ingredients[id],
    earned = reverse ? ingredients[id] : [id];
  for (const piece of pay) await deposit(p, press, piece);
  assert.deepEqual(await inventory(p, 'placed'), sorted(pay));
  await press(action(p, 'accept'));
  const after = await inventory(p);
  assert.deepEqual(
    after,
    sorted([...before.filter((piece) => !pay.includes(piece)), ...earned]),
  );
  assert.deepEqual(await inventory(p, 'placed'), []);
  return after;
}
async function choices(p) {
  const code = p.locator('[data-flight-code]');
  return (await code.count()) &&
    (await code.first().textContent()) !== 'IG1-H-0-D'
    ? ['leaf', 'coral']
    : ['shell', 'blue'];
}
export const market = {
  root,
  home: 'button[data-market-action="home"]',
  replay: 'button[data-market-action="replay"]',
  keyboardPress,
  async start(p) {
    await phase(p, 'trade');
    assert.deepEqual(await inventory(p), sorted(opening));
    assert.deepEqual(await inventory(p, 'placed'), []);
  },
  async wrong(p, press) {
    await press(offer(p, 'shell'));
    await deposit(p, press, 'spool');
    await press(action(p, 'accept'));
    assert.equal(
      await p.locator(root).getAttribute('data-market-result'),
      'missing',
    );
    assert.deepEqual(await inventory(p, 'placed'), ['spool']);
    assert.deepEqual(
      sorted([...(await inventory(p)), ...(await inventory(p, 'placed'))]),
      sorted(opening),
    );
    assert.equal((await inventory(p)).includes('shell'), false);
    await press(action(p, 'withdraw'));
    assert.deepEqual(await inventory(p), sorted(opening));
    await exchange(p, press, 'cone');
    await press(action(p, 'undo'));
    assert.deepEqual(await inventory(p), sorted(opening));
  },
  async first(p, press) {
    const [button] = await choices(p);
    if (button === 'leaf') await exchange(p, press, 'cone');
    await exchange(p, press, button);
  },
  async finish(p, press) {
    const [button, ribbon] = await choices(p);
    if (ribbon === 'coral') await exchange(p, press, 'tassel');
    await exchange(p, press, ribbon);
    assert.deepEqual(await inventory(p), sorted([button, ribbon]));
    await press(action(p, 'dress'));
    await phase(p, 'dress');
    for (const id of button === 'shell' ? [button, ribbon] : [ribbon, button]) {
      await press(item(p, id));
      await press(action(p, 'pin'));
    }
    await phase(p, 'show');
    const pins = await inventory(p, 'pinned');
    assert.deepEqual(pins, sorted([button, ribbon]));
    await p.locator('[data-market-friend]').waitFor();
  },
};
