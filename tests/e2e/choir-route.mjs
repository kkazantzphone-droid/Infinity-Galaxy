import assert from 'node:assert/strict';

// The caller opens the choir through the edition's illustrated story menu.
// The same route can run against the portable file or the extracted Windows game.
export async function playFireflyChoir(page, input = 'mouse') {
  const stage = page.locator('[data-firefly-choir]');
  const note = (name) => stage.locator(`[data-choir-bell="${name}"]`);
  const expectStage = (attribute, value) =>
    page.locator(`[data-firefly-choir][${attribute}="${value}"]`).waitFor();

  async function activate(button) {
    if (input === 'touch') return button.tap();
    if (input === 'keyboard') {
      await button.focus();
      return page.keyboard.press('Enter');
    }
    return button.click();
  }

  await expectStage('data-choir-round', 1);
  await stage.locator('img').evaluate((picture) => picture.decode());
  assert.equal(await note('star').getAttribute('data-cued'), 'true');
  await activate(note('leaf'));
  await stage.locator('[data-choir-retry="true"]').waitFor();
  await expectStage('data-choir-progress', 0);
  await activate(note('star'));
  await expectStage('data-choir-round', 2);
  await activate(note('moon'));
  await expectStage('data-choir-progress', 1);
  await activate(note('leaf'));
  await stage.locator('[data-choir-retry="true"]').waitFor();
  await expectStage('data-choir-progress', 1);
  await activate(stage.locator('[data-choir-replay]'));
  await expectStage('data-choir-progress', 1);
  await activate(note('star'));
  await expectStage('data-choir-round', 3);
  for (const bell of ['leaf', 'star', 'moon']) {
    await activate(note(bell));
  }
  await expectStage('data-choir-finished', 'true');
  assert.equal(await stage.getAttribute('data-choir-lanterns'), '3');
  await stage.locator('[data-choir-home]').waitFor();
}
