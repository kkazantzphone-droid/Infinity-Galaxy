import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  writeFile,
} from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { assertThreeBeacons, threeBeaconMap } from '../gulls-side-trip.mjs';
import { boards } from './boards.mjs';
import { narrowTouch, withWindowsGame } from './windows-game.mjs';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { evidence: { type: 'string' }, revision: { type: 'string' } },
});
const [exePath, ...chosen] = positionals;
if (!exePath)
  throw new Error(
    'Supply the path to the executable from an extracted Windows ZIP.',
  );
if (values.revision)
  assert.match(
    values.revision,
    /^[a-f0-9]{40}$/i,
    'Expected a full source commit SHA.',
  );
const names = chosen.length ? chosen : Object.keys(boards);
for (const name of names)
  assert.ok(Object.hasOwn(boards, name), 'Unknown board: ' + name);
const exe = await realpath(exePath);
const report = {
  sourceRevision: values.revision ?? null,
  executableSHA256: createHash('sha256')
    .update(await readFile(exe))
    .digest('hex'),
  boards: [],
};
let evidence;
if (values.evidence) {
  await mkdir(values.evidence, { recursive: true });
  evidence = await mkdtemp(join(values.evidence, 'windows-'));
  console.log('Evidence directory:', evidence);
}

const keys = ['comet', 'moon', 'sun'].map(
  (ship) => 'math-adventure.desktop.flight.v1.' + ship,
);
const ships = [
  JSON.stringify({ version: 1, difficulty: 'explorer', code: threeBeaconMap }),
  JSON.stringify({ version: 1, code: 'IG1-H-2-D', difficulty: 'captain' }),
  null,
];
const rawShips = (page) =>
  page.evaluate(
    (keys) => keys.map((key) => globalThis.localStorage.getItem(key)),
    keys,
  );
const click = (button) => button.click();
const enter = (button) => button.press('Enter');

async function assertShips(page) {
  assert.deepEqual(await rawShips(page), ships);
  assert.equal(
    await page.locator('[data-desktop-sound]').getAttribute('aria-pressed'),
    'false',
  );
}
async function openMap(page) {
  await assertShips(page);
  await page
    .locator('[data-desktop-slot="comet"][data-slot-kind="ready"]')
    .click();
  await page.locator('[data-desktop-continue]').click();
  await assertThreeBeacons(page);
}
async function tabTo(page, control) {
  const count = await control.evaluate(
    (target) =>
      [
        ...target.ownerDocument.querySelectorAll(
          'button, input, select, textarea, a[href], [tabindex]',
        ),
      ].filter(
        (el) =>
          el.tabIndex >= 0 &&
          !el.matches(':disabled') &&
          el.getClientRects().length > 0,
      ).length,
  );
  const visited = new Set();
  // WebView2 can hand focus across its native window boundary at the end of a lap.
  for (let i = 0; i <= 2 * count + 4; i++) {
    if (await control.evaluate((el) => el === el.ownerDocument.activeElement))
      return { presses: i, visibleControls: count, visited: [...visited] };
    await page.keyboard.press('Tab', { delay: 35 });
    const active = await control.evaluate(async (target) => {
      await new Promise((resolve) => globalThis.requestAnimationFrame(resolve));
      const el = target.ownerDocument.activeElement;
      return (
        el.dataset.nightStory ?? el.getAttribute('aria-label') ?? el.tagName
      );
    });
    visited.add(active);
  }
  throw new Error(
    'Tab did not reach the pictured invitation. Focus visited ' +
      [...visited].join(', '),
  );
}

async function checkBoard(name, game, result) {
  result.hostLaunches = game.launches;
  const board = boards[name];
  const card = (page) => page.locator(`[data-night-story="${name}"]:visible`);
  const errors = [];
  async function menu() {
    const page = await game.open();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    return page;
  }
  async function home(page, press) {
    await press(page.locator(board.home));
    await page.locator('dialog[open]').waitFor({ state: 'hidden' });
    await assertShips(page);
  }
  async function capture(page, label) {
    if (!evidence) return;
    const file = name + '-' + label + '.png';
    await page.screenshot({
      path: join(evidence, file),
      animations: 'disabled',
    });
    result.screenshots.push(file);
  }

  let page = await menu();
  result.webview = game.version();
  assert.deepEqual(await rawShips(page), [null, null, null]);
  // Only the fresh synthetic profile is seeded. The child-facing walkthrough begins after relaunch.
  await page.evaluate(
    ({ keys, ships }) => {
      keys.forEach((key, index) => {
        if (ships[index] !== null)
          globalThis.localStorage.setItem(key, ships[index]);
      });
      globalThis.localStorage.setItem(
        'math-adventure.desktop.language.v1',
        'el-GR',
      );
    },
    { keys, ships },
  );
  await game.close();
  page = await menu();
  await assertShips(page);
  result.titleKeyboard = await tabTo(page, card(page));
  await page.keyboard.press('Enter');
  await board.start(page);
  const keyboardPress = board.keyboardPress ?? enter;
  await board.wrong(page, keyboardPress);
  await board.first(page, keyboardPress);
  await board.finish(page, keyboardPress);
  await home(page, enter);
  await page.locator('[data-desktop-menu]').waitFor();
  assert.equal(
    await page.locator('[data-desktop-slot][aria-pressed="true"]').count(),
    0,
  );
  result.passed.push(
    'title entry without selecting a ship, wrong choice, keyboard ending and return',
  );

  await openMap(page);
  await click(card(page));
  await board.start(page);
  await board.first(page, click);
  await home(page, click);
  await assertThreeBeacons(page);
  result.passed.push('early map return preserves raw slots');
  await click(card(page));
  await board.first(page, click);
  await assertShips(page);
  await game.close();
  page = await menu();
  await openMap(page);
  await click(card(page));
  await board.start(page);
  await capture(page, 'desktop-start');
  await board.wrong(page, click);
  await board.first(page, click);
  await board.finish(page, click);
  await capture(page, 'ending');
  await home(page, click);
  await assertThreeBeacons(page);
  result.passed.push(
    'mid-board cold relaunch restores map, second play reaches ending and returns',
  );

  const tap = await narrowTouch(page);
  const titles = [];
  for (const locale of ['de-DE', 'en-GB', 'el-GR']) {
    await page.locator('[data-desktop-locale]').selectOption(locale);
    await tap(card(page));
    await board.start(page);
    const content = page.locator(board.root);
    assert.equal(
      await content.evaluate((el) => el.closest('[lang]')?.lang),
      locale,
    );
    titles.push(await content.getByRole('heading', { level: 2 }).innerText());
    assert.ok(
      await content.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    if (locale === 'el-GR') await capture(page, 'narrow-start');
    await board.wrong(page, tap);
    await board.first(page, tap);
    await board.finish(page, tap);
    await home(page, tap);
    await assertThreeBeacons(page);
  }
  assert.equal(new Set(titles).size, 3);
  result.passed.push(
    'three locales at 360×740, reduced motion, touch recovery and ending, no board overflow',
  );

  await page.locator('[data-expedition-visit="numeria"]').click();
  const stations = page.locator('[data-expedition-sequence] [data-station]');
  assert.deepEqual(
    await stations.evaluateAll((items) =>
      items.map((item) => item.dataset.station),
    ),
    ['4', '5', '?', '7', '8'],
  );
  await page.locator('[data-expedition-hub]').click();
  await assertThreeBeacons(page);
  await assertShips(page);
  assert.deepEqual(errors, []);
  result.passed.push(
    'partial Numeria puzzle and all three original raw ship slots intact; no page errors',
  );
}

for (const name of names) {
  const result = { name, passed: [], screenshots: [] };
  report.boards.push(result);
  try {
    await withWindowsGame(exe, (game) => checkBoard(name, game, result));
    result.status = 'pass';
  } catch (error) {
    result.status = 'fail';
    console.error(name, error);
    process.exitCode = 1;
  }
}
const json = JSON.stringify(report, null, 2) + '\n';
if (evidence) await writeFile(join(evidence, 'results.json'), json);
console.log(json);
