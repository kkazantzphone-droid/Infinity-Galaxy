import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-leap]';
const action = (id) => '[data-leap-action="' + id + '"]';
const goals = [
  [
    [
      [6, 1],
      [7, 2],
      [1, 3],
    ],
    [
      [7, 2],
      [6, 1],
      [2, 0],
    ],
  ],
  [
    [
      [6, 8],
      [5, 3],
      [0, 7],
      [7, 9],
    ],
    [
      [5, 3],
      [6, 8],
      [0, 7],
      [8, 6],
    ],
  ],
];
const records = new WeakMap();
const occupants = (page) =>
  page
    .locator('[data-leap-pad]')
    .evaluateAll((pads) => pads.map((p) => Number(p.dataset.occupant)));

async function hop(page, press, from, to) {
  const control = (id) => page.locator(action(id)),
    board = page.locator(root);
  const before = await occupants(page),
    jumper = before[from];
  assert.ok(jumper >= 0);
  assert.equal(before[to], -1);
  if (press === keyboardPress) {
    for (
      let i = 0;
      i < before.length &&
      Number(await board.getAttribute('data-leap-selected')) !== from;
      i++
    )
      await press(control('frog'));
    assert.equal(Number(await board.getAttribute('data-leap-selected')), from);
    for (
      let i = 0;
      i < 4 && Number(await board.getAttribute('data-leap-target')) !== to;
      i++
    )
      await press(control('pad'));
    assert.equal(Number(await board.getAttribute('data-leap-target')), to);
    await press(control('hop'));
  } else {
    await press(page.locator('[data-leap-pad="' + from + '"]'));
    await press(page.locator('[data-leap-pad="' + to + '"]'));
  }
  await page
    .locator('[data-leap-pad="' + to + '"][data-occupant="' + jumper + '"]')
    .waitFor();
  const after = await occupants(page);
  assert.equal(after[from], -1);
  const over = before.findIndex(
    (frog, i) => i !== from && frog >= 0 && after[i] === -1,
  );
  assert.ok(over >= 0);
  assert.equal(
    await page
      .locator('[data-leap-bank]')
      .last()
      .getAttribute('data-leap-bank'),
    String(before[over]),
  );
  return { guest: before[over], after };
}
async function complete(page, press, pond, observe) {
  const id = (await atStoryHarbour(page)) ? 0 : 1,
    history = [];
  if (pond === 1) {
    const opening = await hop(page, press, 6, 8);
    await hop(page, press, 8, 1);
    assert.equal(
      await page.locator(root).getAttribute('data-leap-note'),
      'rest',
    );
    await observe?.('second-pond-dead-end');
    await press(page.locator(action('back')));
    assert.deepEqual(await occupants(page), opening.after);
    await press(page.locator(action('back')));
  }
  for (const [a, b] of goals[pond][id])
    history.push(await hop(page, press, a, b));
  assert.equal(
    await page.locator(root).getAttribute('data-leap-note'),
    'ready',
  );
  await press(page.locator(action('keep')));
  return history;
}
export const leapfrog = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(page) {
    await page
      .locator(root + '[data-leap-pond="0"][data-leap-hops="0"]')
      .waitFor();
    assert.deepEqual(await occupants(page), [-1, -1, -1, -1, 0, 1, 2, 3]);
  },
  async wrong(page, press, observe) {
    if (press !== keyboardPress) {
      await press(page.locator('[data-leap-pad="6"]'));
      await press(page.locator('[data-leap-pad="2"]'));
      assert.equal(
        await page.locator(root).getAttribute('data-leap-note'),
        'short',
      );
    }
    await hop(page, press, 6, 1);
    await observe?.('first-guest-at-bank');
    await press(page.locator(action('back')));
    assert.deepEqual(await occupants(page), [-1, -1, -1, -1, 0, 1, 2, 3]);
  },
  async first(page, press, observe) {
    records.set(page, await complete(page, press, 0, observe));
    await page
      .locator(root + '[data-leap-pond="1"][data-leap-hops="0"]')
      .waitFor();
  },
  async finish(page, press, observe) {
    const runs = [records.get(page), await complete(page, press, 1, observe)],
      board = page.locator(root);
    await page.locator(root + '[data-leap-phase=picnic]').waitFor();
    for (const [i, steps] of runs.entries()) {
      const party = page.locator('[data-leap-party="' + i + '"]');
      assert.deepEqual(
        await party
          .locator('[data-leap-guest]')
          .evaluateAll((gs) => gs.map((g) => Number(g.dataset.leapGuest))),
        steps.map((h) => h.guest),
      );
      const survivor = steps.at(-1).after.find((f) => f >= 0);
      assert.equal(
        await party
          .locator('[data-leap-survivor]')
          .getAttribute('data-leap-survivor'),
        String(survivor),
      );
      if (press === keyboardPress)
        await press(page.locator(action(i ? 'second' : 'first')));
      else await press(party);
      for (const [j, h] of steps.entries()) {
        await press(page.locator(action('next')));
        assert.equal(
          await board.getAttribute('data-leap-frame'),
          String(j + 1),
        );
        assert.equal(
          await page
            .locator('[data-leap-bank]')
            .last()
            .getAttribute('data-leap-bank'),
          String(h.guest),
        );
      }
      await press(page.locator(action('before')));
      await press(page.locator(action('both')));
    }
    await observe?.('both-frog-picnics');
  },
};
