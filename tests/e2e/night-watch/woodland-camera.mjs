import assert from 'node:assert/strict';

const root = '[data-woodland-camera]';
const scene = (page) => page.locator('[data-camera-scene]');
const action = (page, name) => page.locator(`[data-camera-action="${name}"]`);
const phase = (page, count, name) =>
  page.locator(
    `${root}[data-camera-count="${count}"][data-camera-phase="${name}"]`,
  );
// Percentages measured on the clearing painting, independently of the game's hit test.
const friends = [
  { name: 'squirrel', x: 27.5, y: 19.5 },
  { name: 'kingfisher', x: 79.5, y: 17 },
  { name: 'badger', x: 74, y: 62.2 },
];

async function frame(page) {
  const [field, sight] = await Promise.all([
    page.locator('[data-camera-art]').boundingBox(),
    page.locator('[data-camera-sight]').boundingBox(),
  ]);
  assert.ok(field?.width && field?.height && sight?.width && sight?.height);
  return {
    x: (100 * (sight.x - field.x)) / field.width,
    y: (100 * (sight.y - field.y)) / field.height,
    width: (100 * sight.width) / field.width,
    height: (100 * sight.height) / field.height,
  };
}

async function crop(view, source) {
  // The actual SVG photo must show a smaller region of the very same painted landscape.
  return view.evaluate((svg, clearing) => {
    const image = svg.querySelector('image');
    const box = svg.viewBox.baseVal;
    const width = image.width.baseVal.value,
      height = image.height.baseVal.value;
    if (
      image.href.baseVal !== clearing ||
      box.width <= 0 ||
      box.width >= width ||
      box.height <= 0 ||
      box.height >= height
    ) {
      throw Error('Expected a real crop of the clearing painting.');
    }
    return {
      x: (100 * (box.x - image.x.baseVal.value)) / width,
      y: (100 * (box.y - image.y.baseVal.value)) / height,
      width: (100 * box.width) / width,
      height: (100 * box.height) / height,
    };
  }, source);
}

async function aim(page, press, x, y) {
  const board = page.locator(root);
  for (const [axis, target, negative, positive] of [
    ['x', x, 'left', 'right'],
    ['y', y, 'up', 'down'],
  ]) {
    for (let step = 0; step < 15; step++) {
      const position = Number(await board.getAttribute('data-camera-' + axis));
      if (Math.abs(position - target) <= 4) break;
      await press(action(page, target > position ? positive : negative));
    }
  }
  const shot = await frame(page);
  assert.ok(
    Math.abs(shot.x + shot.width / 2 - x) <= 5 &&
      Math.abs(shot.y + shot.height / 2 - y) <= 5,
    'The pictured viewfinder must reach the requested part of the clearing.',
  );
  return shot;
}

function sameFrame(saved, sight) {
  for (const key of ['x', 'y', 'width', 'height'])
    assert.ok(
      Math.abs(saved[key] - sight[key]) < 1.5,
      'The developed picture must use the player’s actual frame: ' + key,
    );
}

async function photograph(page, press, index) {
  const animal = friends[index];
  const board = page.locator(root);
  assert.equal(await board.getAttribute('data-camera-subject'), animal.name);
  const source = await board.locator('[data-camera-art]').getAttribute('src');
  const clue = await crop(
    board.locator('[data-camera-clue]:visible').first(),
    source,
  );
  assert.ok(
    animal.x >= clue.x &&
      animal.x <= clue.x + clue.width &&
      animal.y >= clue.y &&
      animal.y <= clue.y + clue.height,
    'The clue card must contain the painted animal.',
  );
  const shot = await aim(page, press, animal.x, animal.y);
  await press(action(page, 'shutter'));
  await phase(page, index + 1, 'photo').waitFor();
  const photo = board
    .locator(`[data-camera-photo="${animal.name}"]:visible`)
    .first();
  sameFrame(await crop(photo, source), shot);
  await phase(page, index + 1, index === 2 ? 'portrait' : 'aim').waitFor();
}

export const woodlandCamera = {
  root,
  home: '[data-camera-action="home"]',
  async keyboardPress(button) {
    const name = await button.getAttribute('data-camera-action');
    const key = {
      left: 'ArrowLeft',
      right: 'ArrowRight',
      up: 'ArrowUp',
      down: 'ArrowDown',
      shutter: 'Enter',
    }[name];
    if (key) await scene(button.page()).press(key);
    else await button.press('Enter');
  },
  async start(page) {
    await phase(page, 0, 'aim').waitFor();
    const opening = await frame(page);
    assert.ok(
      Math.abs(opening.x + opening.width / 2 - 50) < 1 &&
        Math.abs(opening.y + opening.height / 2 - 76) < 1,
    );
    await page.locator('[data-camera-clue]:visible').waitFor();
  },
  async wrong(page, press) {
    const before = await frame(page);
    await press(action(page, 'shutter'));
    await phase(page, 0, 'miss').waitFor();
    sameFrame(await frame(page), before);
    const clearing = await page
      .locator('[data-camera-art]')
      .getAttribute('src');
    sameFrame(
      await crop(page.locator('[data-camera-outtake]:visible'), clearing),
      before,
    );
    assert.equal(await page.locator('[data-camera-photo]:visible').count(), 0);
  },
  async first(page, press) {
    await photograph(page, press, 0);
  },
  async finish(page, press) {
    const art = page.locator('[data-camera-art]');
    await art.evaluate((img) => img.decode());
    const clearing = await art.getAttribute('src');
    const first = page
      .locator('[data-camera-photo="squirrel"]:visible')
      .first();
    const original = await crop(first, clearing);
    const wrongAnimal = await aim(page, press, friends[0].x, friends[0].y);
    await press(action(page, 'shutter'));
    await phase(page, 1, 'miss').waitFor();
    sameFrame(
      await crop(page.locator('[data-camera-outtake]:visible'), clearing),
      wrongAnimal,
    );
    assert.deepEqual(await crop(first, clearing), original);
    await photograph(page, press, 1);
    await photograph(page, press, 2);
    assert.deepEqual(
      await page
        .locator('[data-camera-photo]:visible')
        .evaluateAll((photos) =>
          photos.map((photo) => photo.dataset.cameraPhoto),
        ),
      friends.map((friend) => friend.name),
    );
    await art.evaluate((img) => img.decode());
    assert.ok(
      clearing !== (await art.getAttribute('src')),
      'Expected the woodland group portrait.',
    );
    await action(page, 'replay').waitFor();
  },
};
