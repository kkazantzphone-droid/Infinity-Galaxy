import assert from 'node:assert/strict';

export async function keyboardPress(control) {
  const p = control.page(),
    limit = (await p.locator('button,select,[tabindex]').count()) + 3;
  for (
    let i = 0;
    i < limit && !(await control.evaluate((n) => document.activeElement === n));
    i++
  )
    await p.keyboard.press('Tab');
  assert.ok(await control.evaluate((n) => document.activeElement === n));
  await p.keyboard.press('Enter');
}
