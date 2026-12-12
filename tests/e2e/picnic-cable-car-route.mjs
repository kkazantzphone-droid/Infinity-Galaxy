import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-cable-story]',
  btn = (k) => '[data-cable-action="' + k + '"]',
  guest = (k) => '[data-cable-board="' + k + '"]',
  memo = new WeakMap();
const settle = (p) => p.locator(root + '[data-cable-busy="false"]').waitFor();
const hit = async (p, f, k) => {
  await f(p.locator(btn(k)));
  await settle(p);
};
const read = (p) =>
  p.locator(root).evaluate((n) => ({
    code: n.dataset.cableCode,
    load: n.dataset.cableLoad,
    count: +n.dataset.cableCount,
    ready: n.dataset.cableReady === 'true',
    warn: [...n.querySelectorAll('[data-cable-needs]')].map(
      (e) => e.dataset.cableNeeds,
    ),
    car: n.querySelector('[data-cable-car-body]').getAttribute('data-x'),
    arrivals: [...n.querySelectorAll('[data-cable-guest]')].map((g) => [
      g.dataset.cableGuest,
      g.dataset.x,
      g.dataset.y,
      g.querySelector('image').getAttribute('href').length,
    ]),
    rug: !!n.querySelector('[data-cable-blanket]'),
  }));
async function travel(p, f, i, observe) {
  const harbour = await atStoryHarbour(p);
  const routes = i
    ? harbour
      ? [['yarn', 'puppy'], [], ['kitten', 'bone']]
      : [['kitten', 'bone'], [], ['puppy', 'yarn']]
    : [
        ['rabbit'],
        [],
        [harbour ? 'puppy' : 'carrots'],
        ['rabbit'],
        [harbour ? 'carrots' : 'puppy'],
        [],
        ['rabbit'],
      ];
  const days = [await read(p)];
  for (const [n, party] of routes.entries()) {
    for (const g of party) await f(p.locator(guest(g)));
    assert.equal((await read(p)).load, party.join(','));
    if (n === 0)
      await observe?.(
        i ? 'two-seats-filled-for-playtime' : 'rabbit-and-dagny-in-the-basket',
      );
    await hit(p, f, 'go');
    const now = await read(p);
    assert.equal(now.count, n + 1);
    assert.equal(now.code[0], n % 2 ? '0' : '1');
    assert.equal(now.car, n % 2 ? '171' : '369');
    days.push(now);
    if (n === 3) await observe?.('rabbit-travels-back-with-dagny');
  }
  const last = days.at(-1);
  assert.ok(last.ready && last.rug);
  assert.ok(last.arrivals.every((row) => row[3] > 2000));
  await observe?.(
    i
      ? 'everyone-at-the-toy-picnic'
      : 'rabbit-carrot-and-puppy-at-their-picnic',
  );
  await hit(p, f, 'keep');
  return days;
}
export const picnicCableCar = {
  root,
  home: btn('home'),
  replay: btn('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-cable-stage="0"]').waitFor();
    assert.equal((await read(p)).code, '0000');
  },
  async wrong(p, f, observe) {
    await f(p.locator(guest('puppy')));
    await hit(p, f, 'go');
    const blocked = await read(p);
    assert.deepEqual(blocked.warn, ['rabbit', 'carrots']);
    assert.equal(blocked.count, 0);
    assert.equal(blocked.code, '0000');
    await observe?.('the-rabbit-needs-company-with-the-carrots');
    await f(p.locator(guest('puppy')));
    await f(p.locator('[data-cable-help]'));
    assert.ok((await p.locator('.cable-clue img').count()) === 2);
    await f(p.locator('[data-cable-help]'));
  },
  async first(p, f, observe) {
    memo.set(p, await travel(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const books = [memo.get(p), await travel(p, f, 1, observe)];
    await p.locator(root + '[data-cable-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-cable-picture="' + i + '"]'));
      const day = books[i],
        end = await read(p);
      assert.equal(end.code, day.at(-1).code);
      assert.deepEqual(end.arrivals, day.at(-1).arrivals);
      await hit(p, f, 'startTrip');
      assert.equal((await read(p)).code, day[0].code);
      for (let n = 1; n < day.length; n++) {
        await hit(p, f, 'step');
        const now = await read(p);
        assert.equal(now.code, day[n].code);
        assert.equal(now.car, day[n].car);
      }
    }
    await observe?.('both-of-dagnys-personal-picnics');
  },
};
