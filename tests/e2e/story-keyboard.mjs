import assert from 'node:assert/strict';

export async function tabBudget(page) {
  const controls = page.locator(
    'a[href],button,input,select,textarea,summary,iframe,[tabindex],[contenteditable="true"]',
  );
  return (await controls.count()) + 3;
}

export async function keyboardPress(control) {
  const p = control.page(),
    limit = await tabBudget(p);
  for (
    let i = 0;
    i < limit && !(await control.evaluate((n) => document.activeElement === n));
    i++
  )
    await p.keyboard.press('Tab');
  assert.ok(await control.evaluate((n) => document.activeElement === n));
  await p.keyboard.press('Enter');
}
