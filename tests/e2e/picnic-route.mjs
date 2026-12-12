import { tabBudget } from './story-keyboard.mjs';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

const board = (page) => page.locator('[data-picnic-baskets]');
const basket = (page, slot) =>
  board(page).locator(`[data-picnic-basket="${slot}"]`);
export const picnicAction = (page, action) =>
  board(page).locator(`[data-picnic-action="${action}"]`);
const phase = (page) => board(page).getAttribute('data-picnic-phase');
const slots = (page, state) =>
  board(page)
    .locator(`[data-picnic-state="${state}"]`)
    .evaluateAll((items) =>
      items.map((item) => Number(item.dataset.picnicBasket)),
    );
const meals = new WeakMap();

export async function picnicKey(control) {
  const page = control.page(),
    id = await control.getAttribute('data-picnic-basket');
  const limit = await tabBudget(page);
  for (let i = 0; i < limit; i++) {
    if (await control.evaluate((el) => document.activeElement === el)) {
      await page.keyboard.press(
        id !== null && Number(id) % 2 === 0 ? 'Space' : 'Enter',
      );
      return;
    }
    const amongBaskets = await page.evaluate(() =>
      document.activeElement?.hasAttribute('data-picnic-basket'),
    );
    await page.keyboard.press(
      id !== null && amongBaskets ? 'ArrowRight' : 'Tab',
    );
  }
  assert.fail('The keyboard did not reach ' + control);
}

export async function freshPicnic(page) {
  await board(page)
    .locator('[data-picnic-art]')
    .evaluate((img) => img.decode());
  assert.equal(await phase(page), 'choose');
  assert.deepEqual(await slots(page, 'closed'), [0, 1, 2, 3, 4, 5]);
  assert.equal(
    await board(page)
      .locator('[data-picnic-treat], [data-picnic-served]')
      .count(),
    0,
  );
  meals.delete(page);
}

// The observer reads a painted treat only after the player has turned its basket over.
async function observe(page, memory) {
  const exposed = await board(page)
    .locator('[data-picnic-state="open"],[data-picnic-state="matched"]')
    .evaluateAll((items) =>
      items.map((el) => {
        const svg = el.querySelector('[data-picnic-treat]');
        const image = svg.querySelector('image');
        const crop = svg.viewBox.baseVal;
        return {
          slot: Number(el.dataset.picnicBasket),
          name: svg.dataset.picnicTreat,
          crop: svg.getAttribute('viewBox'),
          painted:
            !!image?.href.baseVal &&
            crop.width > 0 &&
            crop.width < image.width.baseVal.value &&
            svg.getBoundingClientRect().width > 0,
        };
      }),
    );
  for (const entry of exposed) {
    assert.ok(
      entry.painted,
      'An exposed basket must show a crop of the treat painting.',
    );
    const previous = memory.get(entry.slot);
    if (previous) assert.deepEqual(entry, previous);
    memory.set(entry.slot, entry);
  }
}

async function turn(page, press, memory, id) {
  assert.ok((await slots(page, 'closed')).includes(id));
  await press(basket(page, id));
  await observe(page, memory);
  assert.ok(memory.has(id));
}
async function fold(page, press) {
  if ((await phase(page)) === 'mismatch')
    await press(picnicAction(page, 'close'));
}
function choosePair(ids, memory, equal) {
  for (const left of ids) {
    const right = ids.find(
      (right) =>
        right !== left &&
        (memory.get(right).name === memory.get(left).name) === equal,
    );
    if (right !== undefined) return [left, right];
  }
  return [];
}

// Explore unknown baskets first. Pair each new find with a previously seen
// different treat where possible, so the child can learn the layout before serving.
async function rememberPicnic(page, press) {
  const last = meals.get(page);
  if (last && (await last.element.evaluate((el) => el.isConnected)))
    return last.memory;
  const memory = new Map();
  await observe(page, memory);
  while (memory.size < 6) {
    await fold(page, press);
    let open = await slots(page, 'open');
    let closed = await slots(page, 'closed');
    if (!open.length) {
      await turn(
        page,
        press,
        memory,
        closed.find((slot) => !memory.has(slot)),
      );
      open = await slots(page, 'open');
      closed = await slots(page, 'closed');
    }
    const name = memory.get(open[0]).name;
    const different = closed.find(
      (slot) => memory.has(slot) && memory.get(slot).name !== name,
    );
    const next =
      different ?? closed.find((slot) => !memory.has(slot)) ?? closed[0];
    await turn(page, press, memory, next);
  }
  await fold(page, press);
  assert.equal(new Set([...memory.values()].map((item) => item.name)).size, 3);
  assert.equal(new Set([...memory.values()].map((item) => item.crop)).size, 3);
  meals.set(page, { element: await board(page).elementHandle(), memory });
  return memory;
}

async function servePair(page, press, memory) {
  const [a, b] = choosePair(await slots(page, 'closed'), memory, true);
  assert.ok(
    a !== undefined && b !== undefined,
    'Expected a pair the player has already seen.',
  );
  await turn(page, press, memory, a);
  await turn(page, press, memory, b);
  const name = memory.get(a).name;
  const plate = board(page).locator(`[data-picnic-served="${name}"]`);
  assert.equal(await plate.getAttribute('viewBox'), memory.get(a).crop);
  assert.ok(
    await basket(page, a).evaluate((el) => {
      const src = el.querySelector('[data-picnic-treat] image').href.baseVal;
      return [
        ...el
          .closest('[data-picnic-baskets]')
          .querySelectorAll('[data-picnic-served] image'),
      ].some((image) => image.href.baseVal === src);
    }),
  );
}

export async function wrongPicnic(page, press) {
  const memory = await rememberPicnic(page, press);
  const closed = await slots(page, 'closed');
  const [a, b] = choosePair(closed, memory, false);
  assert.ok(
    a !== undefined && b !== undefined,
    'Expected two different remembered treats.',
  );
  await turn(page, press, memory, a);
  await turn(page, press, memory, b);
  assert.equal(await phase(page), 'mismatch');
  const before = await slots(page, 'open');
  await sleep(2300);
  assert.equal(await phase(page), 'mismatch');
  assert.deepEqual(await slots(page, 'open'), before);
  const third = (await slots(page, 'closed'))[0];
  await turn(page, press, memory, third);
  assert.deepEqual(await slots(page, 'open'), [third]);
  assert.equal(
    await basket(page, a).getAttribute('data-picnic-state'),
    'closed',
  );
  assert.equal(
    await basket(page, b).getAttribute('data-picnic-state'),
    'closed',
  );
  const different = (await slots(page, 'closed')).find(
    (slot) => memory.get(slot).name !== memory.get(third).name,
  );
  await turn(page, press, memory, different);
  await fold(page, press);
}

export async function firstPicnicPair(page, press) {
  const memory = await rememberPicnic(page, press);
  if (!(await slots(page, 'matched')).length)
    await servePair(page, press, memory);
  const matched = await slots(page, 'matched');
  assert.equal(
    matched.length,
    2,
    'A partial picnic should have one served pair.',
  );
  const plate = board(page).locator('[data-picnic-served]');
  const serving = await plate.getAttribute('data-picnic-served');
  const [a, b] = choosePair(await slots(page, 'closed'), memory, false);
  await turn(page, press, memory, a);
  await turn(page, press, memory, b);
  assert.equal(await phase(page), 'mismatch');
  assert.deepEqual(await slots(page, 'matched'), matched);
  assert.equal(await plate.getAttribute('data-picnic-served'), serving);
  await fold(page, press);
  assert.equal(await phase(page), 'choose');
}

export async function finishPicnic(page, press) {
  const memory = await rememberPicnic(page, press);
  while ((await slots(page, 'closed')).length)
    await servePair(page, press, memory);
  assert.equal(await phase(page), 'ready');
  assert.equal((await slots(page, 'matched')).length, 6);
  assert.equal(
    await board(page).locator('[data-picnic-served]:visible').count(),
    3,
  );
  const art = board(page).locator('[data-picnic-art]');
  const blanket = await art.getAttribute('src');
  await press(picnicAction(page, 'serve'));
  await page.locator('[data-picnic-phase="picnic"]').waitFor();
  await art.evaluate((img) => img.decode());
  assert.ok(
    (await art.getAttribute('src')) !== blanket,
    'Serving should reveal the picnic painting.',
  );
  return [...memory.values()]
    .sort((a, b) => a.slot - b.slot)
    .map((face) => face.name);
}
